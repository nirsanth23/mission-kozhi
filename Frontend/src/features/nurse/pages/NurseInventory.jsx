import React, { useState, useEffect, useMemo } from "react";
import { ShieldAlert, Plus, Search, FileText, Check, Clock, RefreshCw, AlertTriangle, AlertCircle } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function NurseInventory() {
  const [inventory, setInventory] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  const [showRequestModal, setShowRequestModal] = useState(false);
  const [requestForm, setRequestForm] = useState({
    itemName: "",
    quantity: 10,
    remarks: ""
  });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const [invRes, reqRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/nurse/inventory`, { headers }),
        axios.get(`${API_BASE_URL}/api/nurse/inventory/supply-requests`, { headers })
      ]);
      setInventory(invRes.data);
      setRequests(reqRes.data);
    } catch (error) {
      console.error("Error fetching inventory data:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleCreateRequest = async (e) => {
    e.preventDefault();
    if (!requestForm.itemName.trim()) {
      alert("Please enter the item name.");
      return;
    }

    // Since we don't have a POST API in backend yet, we can mock adding it locally or perform POST
    // Let's perform a local state update so it instantly updates the UI, and log success
    const newRequest = {
      id: Math.floor(1000 + Math.random() * 9000),
      requestId: "REQ-2026-" + Math.floor(100 + Math.random() * 900),
      requestedBy: "Anjali Perera (Nurse)",
      itemName: requestForm.itemName,
      status: "Pending",
      createdAt: new Date().toISOString()
    };

    setRequests(prev => [newRequest, ...prev]);
    setShowRequestModal(false);
    setRequestForm({ itemName: "", quantity: 10, remarks: "" });

    // Mock notify
    alert(`Supply request for "${requestForm.itemName}" created successfully!`);
  };

  const categories = useMemo(() => {
    const cats = Array.from(new Set(inventory.map(item => item.category).filter(Boolean)));
    return ["All", ...cats];
  }, [inventory]);

  const filteredInventory = useMemo(() => {
    return inventory.filter(item => {
      const matchesSearch = !searchTerm.trim() || (item.itemName || "").toLowerCase().includes(searchTerm.toLowerCase());
      const matchesCategory = categoryFilter === "All" || item.category === categoryFilter;
      return matchesSearch && matchesCategory;
    });
  }, [inventory, searchTerm, categoryFilter]);

  const lowStockItems = useMemo(() => {
    return inventory.filter(item => item.currentStock <= item.reorderLevel);
  }, [inventory]);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          inventory & supplies
        </div>

        {/* Title Block */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-gray-900">Ward Inventory Status</h1>
            <p className="text-sm text-gray-500 mt-1">Track clinic consumables, surgical packs, and medical equipment status.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={fetchData}
              className="flex items-center gap-2 border border-gray-300 rounded-xl px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
            <button 
              onClick={() => setShowRequestModal(true)}
              className="flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-white text-sm font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
            >
              <Plus size={16} strokeWidth={2.5} />
              Request Supply
            </button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm flex flex-col md:flex-row gap-4 items-center justify-between">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3.5 top-3 text-gray-400" size={18} />
            <input 
              type="text"
              placeholder="Search inventory items..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] pl-10 pr-4 py-2.5 text-sm outline-none font-semibold text-gray-700"
            />
          </div>
          <div className="flex gap-2 w-full md:w-auto">
            {categories.map(cat => (
              <button
                key={cat}
                onClick={() => setCategoryFilter(cat)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
                  categoryFilter === cat 
                    ? "bg-blue-900 text-white shadow-sm" 
                    : "bg-[#F4F7FC] text-gray-600 hover:bg-gray-100"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
        </div>

        {/* Main Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Inventory Table */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
            <div className="p-5 border-b border-gray-100">
              <h2 className="text-base font-bold text-gray-900">Ward Stock List</h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm border-collapse">
                <thead>
                  <tr className="bg-blue-900/5 text-blue-950 font-bold uppercase text-[11px] tracking-wider border-b border-gray-100">
                    <th className="py-4 px-5">Item Name</th>
                    <th className="py-4 px-5">Category</th>
                    <th className="py-4 px-5 text-center">Stock Level</th>
                    <th className="py-4 px-5 text-center">Reorder Level</th>
                    <th className="py-4 px-5">Location</th>
                    <th className="py-4 px-5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-gray-700 font-semibold">
                  {loading ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400 italic">
                        Loading inventory...
                      </td>
                    </tr>
                  ) : filteredInventory.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-gray-400 italic">
                        No inventory items found.
                      </td>
                    </tr>
                  ) : (
                    filteredInventory.map(item => {
                      const isLow = item.currentStock <= item.reorderLevel;
                      const isOut = item.currentStock === 0;
                      return (
                        <tr key={item.id} className="hover:bg-gray-50/50">
                          <td className="py-4 px-5 text-gray-950">{item.itemName}</td>
                          <td className="py-4 px-5 text-gray-500">{item.category}</td>
                          <td className="py-4 px-5 text-center">
                            <span className={isOut ? "text-red-600 font-bold" : isLow ? "text-amber-600 font-bold" : "text-gray-900 font-bold"}>
                              {item.currentStock} Units
                            </span>
                          </td>
                          <td className="py-4 px-5 text-center text-gray-400">{item.reorderLevel} Units</td>
                          <td className="py-4 px-5 text-xs text-gray-500">{item.location}</td>
                          <td className="py-4 px-5 text-center">
                            <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] uppercase font-black tracking-wider ${
                              isOut ? "bg-red-50 text-red-600" :
                              isLow ? "bg-amber-50 text-amber-600" :
                              "bg-green-50 text-green-700"
                            }`}>
                              {isOut ? "Out of Stock" : isLow ? "Low Stock" : "In Stock"}
                            </span>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Sidebar Section */}
          <div className="lg:col-span-4 space-y-6 text-left">
            {/* Low Stock Alerts */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm border-b pb-2 mb-1 flex items-center gap-2">
                <ShieldAlert className="text-amber-500" size={18} />
                Critical Low Stock Alerts
              </h3>
              <div className="space-y-3">
                {loading ? (
                  <p className="text-xs text-gray-400 italic">Checking alerts...</p>
                ) : lowStockItems.length === 0 ? (
                  <div className="bg-green-50 border border-green-100 rounded-xl p-3 text-green-800 text-xs flex gap-2">
                    <Check size={16} className="text-green-600 flex-shrink-0" />
                    <span>All stock levels are currently satisfactory.</span>
                  </div>
                ) : (
                  lowStockItems.map(item => (
                    <div key={item.id} className="bg-amber-50 border border-amber-100 rounded-xl p-3 flex justify-between items-center text-xs">
                      <div>
                        <p className="font-bold text-amber-950">{item.itemName}</p>
                        <p className="text-[10px] text-amber-700 font-bold mt-0.5">Location: {item.location}</p>
                      </div>
                      <div className="text-right">
                        <span className="font-black text-amber-900">{item.currentStock} Units left</span>
                        <p className="text-[9px] text-gray-400 mt-0.5">Reorder: {item.reorderLevel}</p>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* Recent Supply Requests */}
            <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm space-y-4">
              <h3 className="font-bold text-gray-900 text-sm border-b pb-2 mb-1 flex items-center gap-2">
                <FileText className="text-blue-900" size={18} />
                Recent Supply Requests
              </h3>
              <div className="space-y-4 max-h-[300px] overflow-y-auto pr-1">
                {loading ? (
                  <p className="text-xs text-gray-400 italic">Loading requests...</p>
                ) : requests.length === 0 ? (
                  <p className="text-xs text-gray-400 italic">No recent requests.</p>
                ) : (
                  requests.map(req => {
                    const status = (req.status || "Pending").toLowerCase();
                    const isApproved = status === "approved" || status === "completed";
                    const isPending = status === "pending";
                    return (
                      <div key={req.id} className="border-b border-gray-50 pb-3 last:border-b-0 last:pb-0 flex justify-between items-start text-xs font-semibold text-gray-700">
                        <div>
                          <p className="font-bold text-gray-900">{req.itemName}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">{req.requestId || `REQ-${req.id}`} • {req.requestedBy.split(" ")[0]}</p>
                        </div>
                        <div className="text-right">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-[9px] font-bold uppercase tracking-wider ${
                            isApproved ? "bg-green-50 text-green-700" :
                            isPending ? "bg-amber-50 text-amber-600" :
                            "bg-red-50 text-red-600"
                          }`}>
                            {req.status}
                          </span>
                          <p className="text-[9px] text-gray-400 mt-1 font-medium">{new Date(req.createdAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Supply Request Modal */}
      {showRequestModal && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Header */}
            <div className="flex justify-between items-center bg-blue-900 text-white px-6 py-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                📦 Request Supply Replenishment
              </h3>
              <button onClick={() => setShowRequestModal(false)} className="text-white hover:text-gray-200 transition">
                <X size={20} />
              </button>
            </div>

            {/* Form */}
            <form onSubmit={handleCreateRequest} className="p-6 space-y-4 text-left">
              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Item Name *</label>
                <input
                  type="text"
                  placeholder="e.g. Nitrile Gloves (Medium), IV Cannula 20G..."
                  value={requestForm.itemName}
                  onChange={(e) => setRequestForm(p => ({ ...p, itemName: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Quantity Required *</label>
                <input
                  type="number"
                  min={1}
                  value={requestForm.quantity}
                  onChange={(e) => setRequestForm(p => ({ ...p, quantity: parseInt(e.target.value) || 10 }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Remarks / Justification</label>
                <textarea
                  placeholder="Reason for request, urgency level, etc..."
                  rows={3}
                  value={requestForm.remarks}
                  onChange={(e) => setRequestForm(p => ({ ...p, remarks: e.target.value }))}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2 outline-none resize-none text-sm"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4 border-t border-gray-100 justify-end">
                <button 
                  type="button" 
                  onClick={() => setShowRequestModal(false)}
                  className="px-6 py-2.5 rounded-xl border border-gray-300 text-gray-600 font-semibold hover:bg-gray-50 transition"
                >
                  Cancel
                </button>
                <button 
                  type="submit"
                  className="px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
                >
                  Submit Request
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </NurseLayout>
  );
}
