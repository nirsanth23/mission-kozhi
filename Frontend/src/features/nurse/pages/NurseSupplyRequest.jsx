import React, { useState, useEffect, useMemo } from 'react';
import {
  getNurseContext,
  getNurseSupplyItems,
  createNurseSupplyRequest,
  getMyNurseSupplyRequests,
  getNurseStockMovements
} from '../../../services/nurseService';
import { ShieldAlert, PackageSearch, RefreshCw, Search, ChevronDown, Check } from 'lucide-react';
import NurseLayout from '../component/layout/NurseLayout';


const ALLOWED_ROLES = [
  'WARD_INCHARGE_NURSE',
  'ICU_NURSE',
  'OT_NURSE',
  'DRESSING_NURSE',
  'OUTPATIENT_NURSE',
  'STAFF_NURSE',
  'WARD_NURSE',
  'ICU_INCHARGE_NURSE',
  'OUTPATIENT_ASSISTANT_NURSE'
];

const NurseSupplyRequest = () => {
  const [context, setContext] = useState(null);
  const [loadingContext, setLoadingContext] = useState(true);

  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    itemId: '',
    quantity: '',
    reason: '',
    priority: 'ROUTINE'
  });

  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);

  const categories = useMemo(() => {
    const cats = new Set(items.map(i => i.category).filter(Boolean));
    return ['ALL', ...Array.from(cats)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      const matchesCategory = selectedCategory === 'ALL' || item.category === selectedCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchTerm]);

  const approvedInventory = useMemo(() => {
    const approvedList = requests.filter(req => req.status === "APPROVED");
    const inventoryMap = {};

    // 1. Process all approved requests (including admin direct transfers saved as requests)
    approvedList.forEach(req => {
      if (!req.itemName) return;
      const key = req.itemName.toLowerCase().trim();
      if (!inventoryMap[key]) {
        inventoryMap[key] = {
          itemId: req.itemId,
          itemName: req.itemName,
          totalQty: 0,
          lastApprovedAt: null,
          category: "",
          unit: ""
        };
      }
      inventoryMap[key].totalQty += (req.approvedQuantity || req.requestedQuantity || 0);
      if (!inventoryMap[key].lastApprovedAt || new Date(req.processedAt) > new Date(inventoryMap[key].lastApprovedAt)) {
        inventoryMap[key].lastApprovedAt = req.processedAt;
      }
      const itemDetail = items.find(i => Number(i.id) === Number(req.itemId) || i.name.toLowerCase().trim() === key);
      if (itemDetail) {
        inventoryMap[key].category = itemDetail.category;
        inventoryMap[key].unit = itemDetail.unit;
      }
    });

    // 2. Process all manual stock movements from admin (avoiding duplicates already counted as approved requests)
    (movements || []).forEach(m => {
      if (!m.item) return;
      if (m.user === "Admin (Stock Transfer)") {
        const key = m.item.toLowerCase().trim();
        if (!inventoryMap[key]) {
          inventoryMap[key] = {
            itemId: m.id,
            itemName: m.item,
            totalQty: 0,
            lastApprovedAt: null,
            category: m.category || "General",
            unit: "Units"
          };
          inventoryMap[key].totalQty += Math.abs(m.qty || 0);
          if (!inventoryMap[key].lastApprovedAt || new Date(m.dateTime) > new Date(inventoryMap[key].lastApprovedAt)) {
            inventoryMap[key].lastApprovedAt = m.dateTime;
          }
          const itemDetail = items.find(i => i.name.toLowerCase().trim() === key);
          if (itemDetail) {
            inventoryMap[key].category = itemDetail.category;
            inventoryMap[key].unit = itemDetail.unit;
          }
        }
      }
    });

    return Object.values(inventoryMap);
  }, [requests, items, movements]);

  const [requestsPage, setRequestsPage] = useState(1);
  const [inventoryPage, setInventoryPage] = useState(1);
  const itemsPerPage = 5;

  const paginatedRequests = useMemo(() => {
    const startIndex = (requestsPage - 1) * itemsPerPage;
    return requests.slice(startIndex, startIndex + itemsPerPage);
  }, [requests, requestsPage]);

  const paginatedInventory = useMemo(() => {
    const startIndex = (inventoryPage - 1) * itemsPerPage;
    return approvedInventory.slice(startIndex, startIndex + itemsPerPage);
  }, [approvedInventory, inventoryPage]);

  const totalRequestsPages = Math.ceil(requests.length / itemsPerPage) || 1;
  const totalInventoryPages = Math.ceil(approvedInventory.length / itemsPerPage) || 1;


  useEffect(() => {
    if (!isDropdownOpen) return;
    const handleOutsideClick = (e) => {
      if (!e.target.closest(".searchable-dropdown-container")) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("click", handleOutsideClick);
    return () => document.removeEventListener("click", handleOutsideClick);
  }, [isDropdownOpen]);

  useEffect(() => {
    fetchContext();
  }, []);


  const fetchContext = async () => {
    try {
      const res = await getNurseContext();
      setContext(res.data);
      if (ALLOWED_ROLES.includes(res.data.nurseCategory)) {
        fetchData();
      }
    } catch (err) {
      setError('Failed to load nurse context.');
    } finally {
      setLoadingContext(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsRes, requestsRes, movementsRes] = await Promise.all([
        getNurseSupplyItems(),
        getMyNurseSupplyRequests(),
        getNurseStockMovements()
      ]);
      setItems(itemsRes.data || []);
      setRequests(requestsRes.data || []);
      setMovements(movementsRes.data || []);
      setRequestsPage(1);
      setInventoryPage(1);
    } catch (err) {
      setError('Failed to fetch supply data.');
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!formData.itemId || !formData.quantity || !formData.reason) {
      setError('Please fill in all required fields.');
      return;
    }

    setLoading(true);
    try {
      await createNurseSupplyRequest({
        itemId: Number(formData.itemId),
        quantity: Number(formData.quantity),
        reason: formData.reason,
        priority: formData.priority
      });

      setSuccess('Supply request submitted successfully!');
      setFormData({
        itemId: '',
        quantity: '',
        reason: '',
        priority: 'ROUTINE'
      });
      setSearchTerm('');
      setSelectedCategory('ALL');
      setIsDropdownOpen(false);

      // Refresh requests and movements
      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to submit request.');
    } finally {
      setLoading(false);
    }
  };

  if (loadingContext) {
    return (
      <NurseLayout>
        <div className="p-6">Loading context...</div>
      </NurseLayout>
    );
  }

  if (!context || !ALLOWED_ROLES.includes(context.nurseCategory)) {
    return (
      <NurseLayout>
        <div className="p-6">
          <div className="bg-red-50 text-red-700 p-6 rounded-lg flex flex-col items-center justify-center text-center">
            <ShieldAlert className="w-12 h-12 mb-4 text-red-500" />
            <h2 className="text-xl font-bold mb-2">Access Denied</h2>
            <p>Supply Request is available only for ward/unit nursing request roles.</p>
            <p className="text-sm mt-2 opacity-80">Current Role: {context?.nurseCategory || 'Unknown'}</p>
          </div>
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="p-6 max-w-7xl mx-auto space-y-6">
        <div className="flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold text-gray-800">Supply Request</h1>
          <p className="text-gray-500 text-sm mt-1">
            Nurse: {context.nurseName} ({context.nurseId}) | Role: {context.nurseCategory}
            {context.assignedWard && ` | Unit: ${context.assignedWard}`}
          </p>
        </div>
        <button
          onClick={fetchData}
          disabled={loading}
          className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors"
        >
          <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="bg-red-100 border border-red-400 text-red-700 px-4 py-3 rounded relative">
          {error}
        </div>
      )}

      {success && (
        <div className="bg-green-100 border border-green-400 text-green-700 px-4 py-3 rounded relative">
          {success}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Form Section */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-800 mb-4 flex items-center gap-2">
              <PackageSearch className="w-5 h-5 text-indigo-500" />
              New Request
            </h2>

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Select Item *</label>
                <div className="relative searchable-dropdown-container">
                  <button
                    type="button"
                    onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg text-left bg-white focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none flex justify-between items-center transition-all duration-200"
                  >
                    {(() => {
                      const selectedItem = items.find(item => Number(item.id) === Number(formData.itemId));
                      return (
                        <span className={selectedItem ? "text-gray-800 font-medium" : "text-gray-400"}>
                          {selectedItem
                            ? `${selectedItem.name} ${selectedItem.category ? `(${selectedItem.category})` : ''} - Available: ${selectedItem.availableStock || 0} ${selectedItem.unit || ''}`
                            : "-- Choose an item --"}
                        </span>
                      );
                    })()}
                    <ChevronDown className="w-4 h-4 text-gray-400" />
                  </button>

                  {isDropdownOpen && (
                    <div className="absolute z-10 mt-1.5 w-full bg-white border border-gray-200 rounded-xl shadow-xl max-h-80 overflow-hidden flex flex-col animate-in fade-in slide-in-from-top-2 duration-200">
                      {/* Category Tabs */}
                      {categories.length > 1 && (
                        <div className="flex border-b border-gray-100 overflow-x-auto bg-gray-50/50 p-2 gap-1 select-none custom-scrollbar">
                          {categories.map(cat => (
                            <button
                              key={cat}
                              type="button"
                              onClick={() => setSelectedCategory(cat)}
                              className={`px-3 py-1.5 text-[10px] font-extrabold uppercase tracking-wide rounded-lg whitespace-nowrap transition-all duration-200 ${selectedCategory === cat
                                  ? 'bg-indigo-600 text-white shadow-sm shadow-indigo-600/10'
                                  : 'text-gray-500 hover:text-gray-800 hover:bg-gray-100'
                                }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      )}

                      {/* Search Bar */}
                      <div className="p-2 border-b border-gray-100 flex items-center gap-2 bg-white">
                        <Search className="w-4 h-4 text-gray-400 shrink-0 ml-1" />
                        <input
                          type="text"
                          placeholder="Search items..."
                          value={searchTerm}
                          onChange={(e) => setSearchTerm(e.target.value)}
                          className="w-full text-xs py-1 outline-none bg-transparent text-gray-700 placeholder-gray-400"
                        />
                        {searchTerm && (
                          <button
                            type="button"
                            onClick={() => setSearchTerm('')}
                            className="text-[10px] text-gray-400 hover:text-gray-600 font-bold px-2 py-1 rounded bg-gray-50 hover:bg-gray-100 transition-all"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Filtered Items List */}
                      <div className="overflow-y-auto max-h-48 divide-y divide-gray-50 bg-white">
                        {filteredItems.length === 0 ? (
                          <div className="p-5 text-center text-xs text-gray-400 font-medium">
                            No matching items found.
                          </div>
                        ) : (
                          filteredItems.map(item => {
                            const isChosen = Number(item.id) === Number(formData.itemId);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => {
                                  setFormData(prev => ({ ...prev, itemId: String(item.id) }));
                                  setIsDropdownOpen(false);
                                }}
                                className={`w-full text-left px-4 py-2.5 text-xs flex justify-between items-center transition-all ${isChosen
                                    ? 'bg-indigo-50/70 text-indigo-700 font-bold'
                                    : 'hover:bg-slate-50/70 text-gray-700'
                                  }`}
                              >
                                <div>
                                  <div className="font-semibold text-gray-800">{item.name}</div>
                                  <div className="text-gray-400 text-[10px] mt-0.5 font-medium">
                                    Category: {item.category || 'General'} | Available: {item.availableStock || 0} {item.unit || ''}
                                  </div>
                                </div>
                                {isChosen && <Check className="w-3.5 h-3.5 text-indigo-600 shrink-0" />}
                              </button>
                            );
                          })
                        )}
                      </div>
                    </div>
                  )}
                </div>
                {items.length === 0 && (
                  <p className="text-xs text-red-500 mt-1">No inventory items available.</p>
                )}
              </div>


              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
                <input
                  type="number"
                  name="quantity"
                  min="1"
                  value={formData.quantity}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Priority</label>
                <select
                  name="priority"
                  value={formData.priority}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                >
                  <option value="ROUTINE">Routine</option>
                  <option value="URGENT">Urgent</option>
                  <option value="EMERGENCY">Emergency</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Reason *</label>
                <textarea
                  name="reason"
                  rows="3"
                  value={formData.reason}
                  onChange={handleInputChange}
                  placeholder="Why is this supply needed?"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none resize-none"
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || items.length === 0}
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-medium py-2 px-4 rounded-lg transition-colors disabled:opacity-50"
              >
                {loading ? 'Submitting...' : 'Submit Request'}
              </button>
            </form>
          </div>
        </div>

        {/* Requests Table Section */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50">
              <h2 className="text-lg font-semibold text-gray-800">My Requests</h2>
            </div>

            {requests.length === 0 ? (
              <div className="p-8 text-center text-gray-500">
                <PackageSearch className="w-12 h-12 mx-auto text-gray-300 mb-3" />
                <p>No supply requests submitted yet.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider border-b border-gray-200">
                      <th className="p-4 font-medium">Date/Time</th>
                      <th className="p-4 font-medium">Item</th>
                      <th className="p-4 font-medium">Qty</th>
                      <th className="p-4 font-medium">Priority</th>
                      <th className="p-4 font-medium">Status</th>
                      <th className="p-4 font-medium">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedRequests.map((req) => (
                      <tr key={req.id} className="hover:bg-gray-50 transition-colors">
                        <td className="p-4 text-sm text-gray-600">
                          {new Date(req.requestedAt).toLocaleString()}
                        </td>
                        <td className="p-4">
                          <div className="text-sm font-medium text-gray-800">{req.itemName}</div>
                          <div className="text-xs text-gray-500 truncate max-w-xs" title={req.reason}>
                            {req.reason}
                          </div>
                        </td>
                        <td className="p-4 text-sm text-gray-800">{req.requestedQuantity}</td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                            ${req.priority === 'URGENT' || req.priority === 'EMERGENCY' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}
                          `}>
                            {req.priority}
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium
                            ${req.status === 'PENDING' ? 'bg-yellow-100 text-yellow-800' :
                              req.status === 'APPROVED' || req.status === 'FULFILLED' ? 'bg-green-100 text-green-800' :
                                req.status === 'REJECTED' ? 'bg-red-100 text-red-800' : 'bg-gray-100 text-gray-800'}
                          `}>
                            {req.status}
                          </span>
                        </td>
                        <td className="p-4 text-sm text-gray-600 max-w-[150px] truncate" title={req.pharmacistRemarks || '-'}>
                          {req.pharmacistRemarks || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Pagination for Requests */}
                {totalRequestsPages > 1 && (
                  <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
                    <div className="text-xs text-gray-500 font-medium">
                      Showing page {requestsPage} of {totalRequestsPages} ({requests.length} total requests)
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setRequestsPage(prev => Math.max(prev - 1, 1))}
                        disabled={requestsPage === 1}
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setRequestsPage(prev => Math.min(prev + 1, totalRequestsPages))}
                        disabled={requestsPage === totalRequestsPages}
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Current Inventory Section */}
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-6">
            <div className="px-6 py-4 border-b border-gray-200 bg-gray-50 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-800 flex items-center gap-2">
                <Check className="w-4 h-4 text-emerald-500" />
                Current Ward Inventory (Approved Stock)
              </h2>
            </div>

            {approvedInventory.length === 0 ? (
              <div className="p-8 text-center text-gray-500 text-sm">
                No approved inventory items allocated to this ward/unit yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider border-b border-gray-200">
                      <th className="p-4 font-medium">Item Name</th>
                      <th className="p-4 font-medium">Category</th>
                      <th className="p-4 font-medium">Stock Allocated</th>
                      <th className="p-4 font-medium">Last Dispatched</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {paginatedInventory.map((item, idx) => (
                      <tr key={idx} className="hover:bg-gray-50 transition-colors">
                        <td className="p-4 text-sm font-bold text-gray-800">
                          {item.itemName}
                        </td>
                        <td className="p-4">
                          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-indigo-50 text-indigo-700">
                            {item.category || 'General'}
                          </span>
                        </td>
                        <td className="p-4 text-sm font-black text-[#061E8A]">
                          {item.totalQty} {item.unit || 'Units'}
                        </td>
                        <td className="p-4 text-xs text-gray-500">
                          {item.lastApprovedAt ? new Date(item.lastApprovedAt).toLocaleString() : 'N/A'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {/* Pagination for Inventory */}
                {totalInventoryPages > 1 && (
                  <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex items-center justify-between">
                    <div className="text-xs text-gray-500 font-medium">
                      Showing page {inventoryPage} of {totalInventoryPages} ({approvedInventory.length} total items)
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={() => setInventoryPage(prev => Math.max(prev - 1, 1))}
                        disabled={inventoryPage === 1}
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      >
                        Previous
                      </button>
                      <button
                        onClick={() => setInventoryPage(prev => Math.min(prev + 1, totalInventoryPages))}
                        disabled={inventoryPage === totalInventoryPages}
                        className="px-3 py-1.5 bg-white border border-gray-200 hover:bg-gray-50 text-gray-700 rounded-lg text-xs font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                      >
                        Next
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
    </NurseLayout>
  );
};

export default NurseSupplyRequest;
