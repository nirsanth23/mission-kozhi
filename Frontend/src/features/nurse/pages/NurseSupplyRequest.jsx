import React, { useState, useEffect, useMemo } from 'react';
import {
  getNurseContext,
  getNurseSupplyItems,
  createNurseSupplyRequest,
  getMyNurseSupplyRequests,
  getNurseStockMovements,
  getNurseInventory,
  returnNurseEquipment,
  keepNurseEquipment
} from '../../../services/nurseService';
import {
  ShieldAlert,
  PackageSearch,
  RefreshCw,
  Search,
  ChevronDown,
  Check,
  RotateCcw,
  BookmarkCheck,
  Plus,
  Box,
  Clock,
  CheckCircle,
  Package,
  Send,
  Loader2,
  AlertCircle
} from 'lucide-react';
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";
import NurseLayout from '../component/layout/NurseLayout';
import { useModal } from '../../../components/ModalProvider';
import { useNurseProfile } from '../context/NurseProfileContext';
import NursePageHeader from '../components/common/NursePageHeader';
import NurseEmptyState from '../components/common/NurseEmptyState';
import { customSwal } from "../../../utils/customSwal";

const SUPPLY_REQUEST_CATEGORIES = ['Equipment', 'Consumables'];

const isSupplyRequestCategory = (category) => {
  const normalized = String(category || '').trim().toLowerCase();
  return normalized === 'equipment' || normalized === 'consumable' || normalized === 'consumables';
};

const normalizeSupplyCategory = (category) => {
  const normalized = String(category || '').trim().toLowerCase();
  if (normalized === 'consumable') return 'Consumables';
  if (normalized === 'consumables') return 'Consumables';
  if (normalized === 'equipment') return 'Equipment';
  return category;
};

const isHeadNurseContext = (ctx) => {
  return String(ctx?.assignmentType || ctx?.nurseCategory || ctx?.role || '').trim().toUpperCase() === 'HEAD_NURSE';
};

const NurseSupplyRequest = () => {
  const modal = useModal();
  const { profile, assignmentType } = useNurseProfile();
  const isOTNurse = profile?.nurseCategory === 'OT_NURSE';
  const [context, setContext] = useState(null);
  const [loadingContext, setLoadingContext] = useState(true);

  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [movements, setMovements] = useState([]);
  const [wardInventory, setWardInventory] = useState([]);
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
    const cats = new Set(
      items
        .filter(item => isSupplyRequestCategory(item.category))
        .map(i => normalizeSupplyCategory(i.category))
        .filter(Boolean)
    );
    SUPPLY_REQUEST_CATEGORIES.forEach(category => cats.add(category));
    return ['ALL', ...Array.from(cats)];
  }, [items]);

  const filteredItems = useMemo(() => {
    return items.filter(item => {
      if (!isSupplyRequestCategory(item.category)) return false;
      const matchesCategory = selectedCategory === 'ALL' || normalizeSupplyCategory(item.category) === selectedCategory;
      const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase());
      return matchesCategory && matchesSearch;
    });
  }, [items, selectedCategory, searchTerm]);

  const approvedInventory = useMemo(() => {
    if (wardInventory.length > 0) {
      const inventoryMap = {};

      wardInventory
        .filter(item => isSupplyRequestCategory(item.category))
        .forEach(item => {
          const itemName = String(item.itemName || '').trim();
          const category = normalizeSupplyCategory(item.category);
          const isKept = String(item.status || '').toLowerCase().includes('kept');
          const key = `${itemName.toLowerCase()}::${String(category || '').toLowerCase()}::${isKept ? 'kept' : 'returnable'}`;
          const currentStock = Number(item.currentStock) || 0;

          if (!inventoryMap[key]) {
            inventoryMap[key] = {
              nurseInventoryId: item.id,
              itemId: item.id,
              itemName,
              totalQty: 0,
              lastApprovedAt: item.lastUpdated,
              category,
              unit: "Units",
              status: item.status,
              isKept,
              location: item.location,
              sourceRows: []
            };
          }

          inventoryMap[key].totalQty += currentStock;
          inventoryMap[key].sourceRows.push({
            nurseInventoryId: item.id,
            totalQty: currentStock
          });

          if (!inventoryMap[key].lastApprovedAt || new Date(item.lastUpdated || 0) > new Date(inventoryMap[key].lastApprovedAt || 0)) {
            inventoryMap[key].lastApprovedAt = item.lastUpdated;
          }
          if (currentStock > 0 && !inventoryMap[key].nurseInventoryId) {
            inventoryMap[key].nurseInventoryId = item.id;
          }
        });

      return Object.values(inventoryMap)
        .filter(item => (Number(item.totalQty) || 0) > 0)
        .map(item => ({
          ...item,
          sourceRows: item.sourceRows.filter(row => row.totalQty > 0)
        }));
    }

    const approvedList = requests.filter(req => req.status === "APPROVED");
    const inventoryMap = {};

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

    return Object.values(inventoryMap).filter(item => (Number(item.totalQty) || 0) > 0);
  }, [requests, items, movements, wardInventory]);

  const { currentPage: requestsPage, itemsPerPage: requestsItemsPerPage, setCurrentPage: setRequestsPage, setItemsPerPage: setRequestsItemsPerPage } = usePagination(requests, 5);
  const { currentPage: inventoryPage, itemsPerPage: inventoryItemsPerPage, setCurrentPage: setInventoryPage, setItemsPerPage: setInventoryItemsPerPage } = usePagination(approvedInventory, 5);

  const sortedRequests = useMemo(() => {
    return [...requests].sort((a, b) => {
      return new Date(b.requestedAt || 0) - new Date(a.requestedAt || 0);
    });
  }, [requests]);

  const sortedApprovedInventory = useMemo(() => {
    return [...approvedInventory].sort((a, b) => {
      const aReturnable = normalizeSupplyCategory(a.category) === 'Equipment' && (Number(a.totalQty) || 0) > 0 ? 1 : 0;
      const bReturnable = normalizeSupplyCategory(b.category) === 'Equipment' && (Number(b.totalQty) || 0) > 0 ? 1 : 0;
      if (aReturnable !== bReturnable) return bReturnable - aReturnable;
      return new Date(b.lastApprovedAt || 0) - new Date(a.lastApprovedAt || 0);
    });
  }, [approvedInventory]);

  const paginatedRequests = useMemo(() => {
    return paginateData(sortedRequests, requestsPage, requestsItemsPerPage);
  }, [sortedRequests, requestsPage, requestsItemsPerPage]);

  const paginatedInventory = useMemo(() => {
    return paginateData(sortedApprovedInventory, inventoryPage, inventoryItemsPerPage);
  }, [sortedApprovedInventory, inventoryPage, inventoryItemsPerPage]);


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
      if (isHeadNurseContext(res.data)) {
        return;
      }
      await fetchData();
    } catch (err) {
      const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
      const fallbackContext = {
        nurseName: session.fullName || session.name || session.username || 'Nurse',
        nurseId: session.username || session.userId || 'NURSE',
        nurseCategory: session.role || 'NURSE'
      };
      setContext(fallbackContext);
      if (!isHeadNurseContext(fallbackContext)) {
        await fetchData();
      }
    } finally {
      setLoadingContext(false);
    }
  };

  const fetchData = async () => {
    setLoading(true);
    try {
      const [itemsRes, requestsRes, movementsRes, inventoryRes] = await Promise.all([
        getNurseSupplyItems(),
        getMyNurseSupplyRequests(),
        getNurseStockMovements(),
        getNurseInventory()
      ]);
      setItems(itemsRes.data || []);
      setRequests(requestsRes.data || []);
      setMovements(movementsRes.data || []);
      setWardInventory(inventoryRes.data || []);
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

    const qty = Number(formData.quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setError('Quantity must be a positive whole number.');
      return;
    }

    if (formData.reason.trim().length < 5) {
      setError('Please provide a more detailed reason (at least 5 characters).');
      return;
    }

    setLoading(true);
    try {
      await createNurseSupplyRequest({
        itemId: Number(formData.itemId),
        quantity: qty,
        reason: formData.reason,
        priority: formData.priority
      });

      setSuccess('Supply request submitted successfully!');
      customSwal.fire({ title: 'Success', text: 'Supply request submitted successfully!', icon: 'success' });
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      setFormData({
        itemId: '',
        quantity: '',
        reason: '',
        priority: 'ROUTINE'
      });
      setSearchTerm('');
      setSelectedCategory('ALL');
      setIsDropdownOpen(false);

      await fetchData();
    } catch (err) {
      setError(err.response?.data?.message || err.response?.data || 'Failed to submit request.');
    } finally {
      setLoading(false);
    }
  };

  const handleReturnEquipment = async (item) => {
    if (normalizeSupplyCategory(item.category) !== 'Equipment') {
      setError('Only equipment can be returned to admin inventory.');
      return;
    }

    const availableQty = Number(item.totalQty) || 0;
    if (availableQty <= 0) {
      setError('No equipment stock available to return.');
      return;
    }

    const value = await modal.prompt({
      title: 'Return Equipment',
      message: `Enter quantity of ${item.itemName} to return back to central inventory. Available: ${availableQty}`,
      defaultValue: '1',
      confirmText: 'Return'
    });

    if (value === null) return;
    const qty = Number(value);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Return quantity must be greater than zero.');
      return;
    }
    if (qty > availableQty) {
      setError(`Cannot return more than available stock (${availableQty}).`);
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      let remainingQty = qty;
      const sources = item.sourceRows?.length
        ? item.sourceRows
        : [{ nurseInventoryId: item.nurseInventoryId, totalQty: availableQty }];

      for (const source of sources) {
        if (remainingQty <= 0) break;
        const returnQty = Math.min(Number(source.totalQty) || 0, remainingQty);
        if (returnQty <= 0) continue;
        await returnNurseEquipment(source.nurseInventoryId, returnQty);
        remainingQty -= returnQty;
      }

      setSuccess(`${qty} ${item.itemName} marked as returned and restocked in central inventory.`);
      customSwal.fire({ title: 'Success', text: `${qty} ${item.itemName} returned to central inventory.`, icon: 'success' });
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      await fetchData();
    } catch (err) {
      setError(err.response?.data || 'Failed to return equipment.');
    } finally {
      setLoading(false);
    }
  };

  const handleKeepEquipment = async (item) => {
    if (normalizeSupplyCategory(item.category) !== 'Equipment') {
      setError('Only equipment can be kept in the nurse room.');
      return;
    }

    const availableQty = Number(item.totalQty) || 0;
    if (availableQty <= 0) {
      setError('No equipment stock available to keep.');
      return;
    }

    const value = await modal.prompt({
      title: 'Keep Equipment in Room',
      message: `Enter quantity of ${item.itemName} to store and keep in your room/ward. This will mark the equipment as dispatched (OUT) in the central stock ledger. Available: ${availableQty}`,
      defaultValue: '1',
      confirmText: 'Keep in Room'
    });

    if (value === null) return;
    const qty = Number(value);
    if (!Number.isFinite(qty) || qty <= 0) {
      setError('Quantity must be greater than zero.');
      return;
    }
    if (qty > availableQty) {
      setError(`Cannot keep more than available stock (${availableQty}).`);
      return;
    }

    setLoading(true);
    setError('');
    setSuccess('');
    try {
      let remainingQty = qty;
      const sources = item.sourceRows?.length
        ? item.sourceRows
        : [{ nurseInventoryId: item.nurseInventoryId, totalQty: availableQty }];

      for (const source of sources) {
        if (remainingQty <= 0) break;
        const keepQty = Math.min(Number(source.totalQty) || 0, remainingQty);
        if (keepQty <= 0) continue;
        await keepNurseEquipment(source.nurseInventoryId, keepQty);
        remainingQty -= keepQty;
      }

      setSuccess(`${qty} ${item.itemName} kept in room and marked as OUT in central stock ledger.`);
      customSwal.fire({ title: 'Success', text: `${qty} ${item.itemName} stored in room (marked OUT in ledger).`, icon: 'success' });
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));
      await fetchData();
    } catch (err) {
      setError(err.response?.data || 'Failed to keep equipment.');
    } finally {
      setLoading(false);
    }
  };

  if (loadingContext) {
    return (
      <NurseLayout>
        <div className="py-20 flex justify-center items-center">
          <div className="animate-spin h-8 w-8 border-4 border-[#061E8A] border-t-transparent rounded-full"></div>
        </div>
      </NurseLayout>
    );
  }

  if (isHeadNurseContext(context)) {
    return (
      <NurseLayout>
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <div className="bg-rose-50 text-rose-700 p-12 rounded-2xl border border-rose-200 flex flex-col items-center justify-center text-center">
            <ShieldAlert className="w-16 h-16 mb-4 text-rose-500" />
            <h2 className="text-2xl font-bold mb-2">Access Denied</h2>
            <p className="font-medium text-rose-800">Supply Request is not available for Head Nurse accounts.</p>
            <p className="text-xs font-bold uppercase tracking-wider mt-4 opacity-70">Current Role: HEAD_NURSE</p>
          </div>
        </div>
      </NurseLayout>
    );
  }

  return (
    <NurseLayout>
      <div className="space-y-6 max-w-7xl mx-auto">
        <NursePageHeader 
          title="Supply Request"
          subtitle={`Nurse: ${context.nurseName} (${context.nurseId}) | Role: ${context.nurseCategory} ${context.assignedWard ? `| Unit: ${context.assignedWard}` : ''}`}
        />

        {error && (
          <div className="bg-rose-50 border border-rose-200 text-rose-700 px-4 py-3 rounded-xl flex items-center gap-2">
            <AlertCircle size={16} />
            <span className="font-semibold text-sm">{error}</span>
          </div>
        )}

        {success && (
          <div className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-4 py-3 rounded-xl flex items-center gap-2">
            <CheckCircle size={16} />
            <span className="font-semibold text-sm">{success}</span>
          </div>
        )}


        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Form Section */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-6">
              <h2 className="text-lg font-bold text-slate-800 mb-6 flex items-center gap-2">
                <PackageSearch className="w-5 h-5 text-[#061E8A]" />
                New Request
              </h2>

              <form onSubmit={handleSubmit} className="space-y-5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Select Item *</label>
                  <div className="relative searchable-dropdown-container">
                    <button
                      type="button"
                      onClick={() => setIsDropdownOpen(!isDropdownOpen)}
                      className="w-full px-4 py-2.5 border border-slate-200 rounded-xl text-left bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#061E8A] focus:border-[#061E8A] outline-none flex justify-between items-center transition-all duration-200 text-sm font-medium"
                    >
                      {(() => {
                        const selectedItem = items.find(item => Number(item.id) === Number(formData.itemId));
                        return (
                          <span className={selectedItem ? "text-slate-900 font-semibold" : "text-slate-400"}>
                            {selectedItem
                              ? `${selectedItem.name} ${selectedItem.category ? `(${selectedItem.category})` : ''} - Avail: ${selectedItem.availableStock || 0}`
                              : "-- Choose an item --"}
                          </span>
                        );
                      })()}
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    </button>

                    {isDropdownOpen && (
                      <div className="absolute z-10 mt-2 w-full bg-white border border-slate-200 rounded-xl shadow-lg max-h-80 overflow-hidden flex flex-col">
                        {/* Category Tabs */}
                        {categories.length > 1 && (
                          <div className="flex border-b border-slate-100 overflow-x-auto bg-slate-50 p-2 gap-1 custom-scrollbar">
                            {categories.map(cat => (
                              <button
                                key={cat}
                                type="button"
                                onClick={() => setSelectedCategory(cat)}
                                className={`px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider rounded-lg whitespace-nowrap transition-colors ${selectedCategory === cat
                                  ? 'bg-[#061E8A] text-white'
                                  : 'text-slate-500 hover:text-slate-800 hover:bg-slate-100'
                                  }`}
                              >
                                {cat}
                              </button>
                            ))}
                          </div>
                        )}

                        {/* Search Bar */}
                        <div className="p-3 border-b border-slate-100 flex items-center gap-2 bg-white">
                          <Search className="w-4 h-4 text-slate-400 shrink-0" />
                          <input
                            type="text"
                            placeholder="Search items..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full text-sm py-1 outline-none bg-transparent text-slate-700 placeholder-slate-400 font-medium"
                          />
                          {searchTerm && (
                            <button
                              type="button"
                              onClick={() => setSearchTerm('')}
                              className="text-[10px] text-slate-400 hover:text-slate-600 font-bold px-2 py-1 rounded bg-slate-50 hover:bg-slate-100 transition-colors uppercase tracking-wider"
                            >
                              Clear
                            </button>
                          )}
                        </div>

                        {/* Filtered Items List */}
                        <div className="overflow-y-auto max-h-48 divide-y divide-slate-50 bg-white">
                          {filteredItems.length === 0 ? (
                            <div className="p-5 text-center text-xs text-slate-400 font-medium">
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
                                  className={`w-full text-left px-4 py-3 text-xs flex justify-between items-center transition-colors ${isChosen
                                    ? 'bg-[#EAF6FF] text-[#061E8A]'
                                    : 'hover:bg-slate-50 text-slate-700'
                                    }`}
                                >
                                  <div>
                                    <div className={`font-semibold ${isChosen ? 'text-[#061E8A]' : 'text-slate-800'}`}>{item.name}</div>
                                    <div className="text-slate-400 text-[10px] mt-1 font-semibold uppercase tracking-wider">
                                      Cat: {item.category || 'Gen'} | Avail: {item.availableStock || 0} {item.unit || ''}
                                    </div>
                                  </div>
                                  {isChosen && <Check className="w-4 h-4 text-[#061E8A] shrink-0" />}
                                </button>
                              );
                            })
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                  {items.length === 0 && (
                    <p className="text-[10px] text-rose-500 font-bold uppercase tracking-wider mt-2">No inventory items available.</p>
                  )}
                </div>


                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Quantity <span className="text-rose-500">*</span></label>
                  <input
                    type="number"
                    name="quantity"
                    min="1"
                    step="1"
                    value={formData.quantity}
                    onChange={handleInputChange}
                    className={`w-full px-4 py-2.5 border rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#061E8A] focus:border-[#061E8A] outline-none transition-all text-sm font-medium ${formData.quantity !== '' && (Number(formData.quantity) <= 0 || !Number.isInteger(Number(formData.quantity))) ? 'border-rose-500' : 'border-slate-200'
                      }`}
                    required
                  />
                  {formData.quantity !== '' && (Number(formData.quantity) <= 0 || !Number.isInteger(Number(formData.quantity))) && (
                    <p className="text-[10px] text-rose-500 font-bold mt-2 uppercase tracking-wider">Quantity must be a positive integer.</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Priority</label>
                  <select
                    name="priority"
                    value={formData.priority}
                    onChange={handleInputChange}
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#061E8A] focus:border-[#061E8A] outline-none transition-all text-sm font-medium text-slate-900"
                  >
                    <option value="ROUTINE">Routine</option>
                    <option value="URGENT">Urgent</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">Reason *</label>
                  <textarea
                    name="reason"
                    rows="3"
                    value={formData.reason}
                    onChange={handleInputChange}
                    placeholder="Why is this supply needed?"
                    className="w-full px-4 py-2.5 border border-slate-200 rounded-xl bg-slate-50 focus:bg-white focus:ring-2 focus:ring-[#061E8A] focus:border-[#061E8A] outline-none transition-all text-sm font-medium resize-none placeholder:text-slate-400 text-slate-900"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading || items.length === 0}
                  className="w-full bg-[#061E8A] hover:bg-[#04155f] text-white font-bold py-3 px-4 rounded-xl transition-colors shadow-sm disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {loading ? <Loader2 className="w-5 h-5 animate-spin" /> : <Send className="w-5 h-5" />}
                  {loading ? 'Submitting...' : 'Submit Request'}
                </button>
              </form>
            </div>
          </div>

          {/* Requests Table Section */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50">
                <h2 className="text-lg font-bold text-slate-800">My Requests</h2>
              </div>

              {requests.length === 0 ? (
                <div className="p-12">
                  <NurseEmptyState icon={PackageSearch} title="No Requests" description="No supply requests submitted yet." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-white text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4">Date/Time</th>
                        <th className="px-6 py-4">Item</th>
                        <th className="px-6 py-4">Qty</th>
                        <th className="px-6 py-4">Priority</th>
                        <th className="px-6 py-4">Status</th>
                        <th className="px-6 py-4">Remarks</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                      {paginatedRequests.map((req) => (
                        <tr key={req.id} className="hover:bg-slate-50 transition-colors">
                          <td className="px-6 py-4 text-xs font-semibold text-slate-500">
                            {new Date(req.requestedAt).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            <div className="text-sm font-bold text-slate-900">{req.itemName}</div>
                            <div className="text-[10px] font-semibold text-slate-500 truncate max-w-xs mt-0.5 uppercase tracking-wider" title={req.reason}>
                              {req.reason}
                            </div>
                          </td>
                          <td className="px-6 py-4 font-black text-[#061E8A]">{req.requestedQuantity}</td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider
                            ${req.priority === 'URGENT' || req.priority === 'EMERGENCY' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'}
                          `}>
                              {req.priority}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider
                            ${req.status === 'PENDING' ? 'bg-amber-100 text-amber-800' :
                                req.status === 'APPROVED' || req.status === 'FULFILLED' ? 'bg-emerald-100 text-emerald-800' :
                                  req.status === 'REJECTED' ? 'bg-rose-100 text-rose-800' : 'bg-slate-100 text-slate-700'}
                          `}>
                              {req.status}
                            </span>
                          </td>
                          <td className="px-6 py-4 text-xs text-slate-500 max-w-[150px] truncate" title={req.pharmacistRemarks || '-'}>
                            {req.pharmacistRemarks || '-'}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>

                  {/* Pagination for Requests */}
                  {requests.length > 0 && (
                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                      <Pagination
                        currentPage={requestsPage}
                        totalItems={requests.length}
                        itemsPerPage={requestsItemsPerPage}
                        onPageChange={setRequestsPage}
                        onPageSizeChange={setRequestsItemsPerPage}
                      />
                    </div>
                  )}
                </div>
              )}
            </div>

            {/* Current Inventory Section */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Check className="w-5 h-5 text-emerald-500" />
                  {isOTNurse ? 'Current OT Inventory' : assignmentType === 'CONSULTATION_NURSE' ? 'Current Consultation Room Inventory' : assignmentType === 'OUTPATIENT_NURSE' ? 'Current OPD Unit Inventory' : 'Current Ward Inventory'} (Approved Stock)
                </h2>
              </div>

              {approvedInventory.length === 0 ? (
                <div className="p-12">
                   <NurseEmptyState icon={Package} title="No Inventory" description="No approved inventory items allocated to this ward/unit yet." />
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead className="bg-white text-slate-500 font-bold tracking-wider uppercase text-xs border-b border-slate-200">
                      <tr>
                        <th className="px-6 py-4">Item Name</th>
                        <th className="px-6 py-4">Category</th>
                        <th className="px-6 py-4">Stock Allocated</th>
                        <th className="px-6 py-4">Last Dispatched</th>
                        <th className="px-6 py-4 text-right">Action</th>
                      </tr>
                    </thead>
<tbody className="divide-y divide-slate-100 text-sm font-medium text-slate-700">
                      {paginatedInventory.map((item) => {
                        const isKeptItem = item.isKept || String(item.status || '').toLowerCase().includes('kept');
                        const isEquipment = normalizeSupplyCategory(item.category) === 'Equipment';

                        return (
                          <tr key={`${item.category}-${item.itemName}-${isKeptItem ? 'kept' : 'active'}`} className="hover:bg-slate-50 transition-colors">
                            <td className="px-6 py-4 font-bold text-slate-900">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span>{item.itemName}</span>
                                {isKeptItem ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                    <BookmarkCheck size={11} className="text-emerald-600" />
                                    Kept in OPD Room
                                  </span>
                                ) : isEquipment ? (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-extrabold bg-blue-50 text-blue-700 border border-blue-200">
                                    Returnable
                                  </span>
                                ) : null}
                              </div>
                            </td>
                            <td className="px-6 py-4">
                              <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-[10px] font-bold uppercase tracking-wider bg-[#EAF6FF] text-[#061E8A]">
                                {item.category || 'General'}
                              </span>
                            </td>
                            <td className="px-6 py-4 font-black">
                              {isKeptItem ? (
                                <div>
                                  <span className="text-emerald-700 font-extrabold">{item.totalQty} {item.unit || 'Units'}</span>
                                  <span className="text-[10px] font-semibold text-emerald-600 block">Stored Permanently</span>
                                </div>
                              ) : (
                                <div>
                                  <span className="text-[#061E8A] font-extrabold">{item.totalQty} {item.unit || 'Units'}</span>
                                  {isEquipment && (
                                    <span className="text-[10px] font-semibold text-blue-500 block">Returnable / In Rotation</span>
                                  )}
                                </div>
                              )}
                            </td>
                            <td className="px-6 py-4 text-xs font-semibold text-slate-500">
                              {item.lastApprovedAt ? new Date(item.lastApprovedAt).toLocaleString() : 'N/A'}
                            </td>
                            <td className="px-6 py-4 text-right">
                              {isEquipment ? (
                                isKeptItem ? (
                                  <span className="text-[10px] font-extrabold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-100 select-none">
                                    Stored
                                  </span>
                                ) : (
                                  <div className="flex items-center justify-end gap-2">
                                    <button
                                      type="button"
                                      onClick={() => handleKeepEquipment(item)}
                                      disabled={!item.nurseInventoryId || loading || (Number(item.totalQty) || 0) <= 0}
                                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold hover:bg-emerald-700 disabled:opacity-40 disabled:cursor-not-allowed transition shadow-xs cursor-pointer"
                                      title="Store and permanently keep this equipment in nurse room (Marks OUT in Admin Ledger)"
                                    >
                                      <BookmarkCheck size={13} />
                                      Keep
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() => handleReturnEquipment(item)}
                                      disabled={!item.nurseInventoryId || loading || (Number(item.totalQty) || 0) <= 0}
                                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#061E8A] text-white text-xs font-bold hover:bg-[#04155f] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shadow-sm"
                                      title="Return this equipment back to central store"
                                    >
                                      <RotateCcw size={14} />
                                      Return
                                    </button>
                                  </div>
                                )
                              ) : (
                                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Not returnable</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  {/* Pagination for Inventory */}
                  {approvedInventory.length > 0 && (
                    <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                      <Pagination
                        currentPage={inventoryPage}
                        totalItems={approvedInventory.length}
                        itemsPerPage={inventoryItemsPerPage}
                        onPageChange={setInventoryPage}
                        onPageSizeChange={setInventoryItemsPerPage}
                      />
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
