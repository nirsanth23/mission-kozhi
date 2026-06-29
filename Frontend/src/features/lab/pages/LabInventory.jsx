import React, { useState, useEffect, useMemo } from 'react';
import '../styles/LabPrint.css';
import Swal from 'sweetalert2';
import {
  Package,
  AlertTriangle,
  XCircle,
  Clock,
  Search,
  Plus,
  Trash2,
  History,
  Edit3,
  CheckCircle2,
  Info,
  RefreshCw,
  Printer,
  X,
  PlusCircle,
  Calendar,
  DollarSign,
  FileText,
  TrendingDown,
  TrendingUp,
  Beaker,
  Activity
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Sidebar from '../components/Sidebar';
import { Link } from 'react-router-dom';
import {
  getInventoryItems,
  getInventoryAlerts,
  addInventoryItem,
  addStock,
  logWastage,
  adjustStock,
  updateInventoryItem,
  acknowledgeAlert,
  getReagentConfigs,
  addReagentConfig,
  updateReagentConfig,
  getConsumptionReport,
  getLowStockReport,
  getExpiryReport,
  getItemHistory,
  getAvailability,
  generateInventoryPdf,
  deleteReagentConfig
} from '../services/labService';

const TabButton = ({ active, label, onClick }) => (
  <button
    onClick={onClick}
    className={`px-6 py-3 text-sm font-bold transition-all border-b-2 ${active
      ? 'border-[#061E8A] text-[#061E8A]'
      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-200'
      }`}
  >
    {label}
  </button>
);

const Modal = ({ isOpen, title, onClose, children }) => {
  if (!isOpen) return null;
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/50 backdrop-blur-sm p-4 font-['Poppins',sans-serif]">
      <div className="bg-white rounded-3xl shadow-2xl w-full max-w-md overflow-hidden animate-in fade-in zoom-in duration-200">
        <div className="p-6 border-b border-gray-100 flex justify-between items-center bg-[#F8F9FB]">
          <h3 className="text-lg font-bold text-gray-900">{title}</h3>
          <button onClick={onClose} className="p-2 hover:bg-gray-200 rounded-full transition-colors">
            <X size={20} className="text-gray-500" />
          </button>
        </div>
        <div className="p-6 max-h-[80vh] overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  );
};

const SkeletonRow = () => (
  <tr className="animate-pulse">
    {[1, 2, 3, 4, 5, 6, 7, 8].map(i => (
      <td key={i} className="px-4 py-4"><div className="h-4 bg-gray-100 rounded w-full"></div></td>
    ))}
  </tr>
);

export default function LabInventory() {
  const [activeTab, setActiveTab] = useState('Stock Overview');
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [alerts, setAlerts] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');

  // Local state for modals
  const [isAddItemModalOpen, setAddItemModalOpen] = useState(false);
  const [isAddStockModalOpen, setAddStockModalOpen] = useState(false);
  const [isWastageModalOpen, setWastageModalOpen] = useState(false);
  const [isHistoryModalOpen, setHistoryModalOpen] = useState(false);
  const [isGeneratingPdf, setIsGeneratingPdf] = useState(false);
  const [isEditItemModalOpen, setEditItemModalOpen] = useState(false);
  const [selectedItem, setSelectedItem] = useState(null);
  const [history, setHistory] = useState([]);
  const [generatedPdfs, setGeneratedPdfs] = useState({
    CONSUMPTION: null,
    LOW_STOCK: null,
    EXPIRY: null
  });

  // Local state for reports
  const [reportDates, setReportDates] = useState({ from: '', to: '' });
  const [consumptionReport, setConsumptionReport] = useState(null);
  const [lowStockReport, setLowStockReport] = useState(null);
  const [expiryReport, setExpiryReport] = useState(null);

  // Local state for reagent configs
  const [reagentConfigs, setReagentConfigs] = useState([]);
  const [isAddConfigModalOpen, setAddConfigModalOpen] = useState(false);
  const [availableTests, setAvailableTests] = useState([]);
  const [selectedTestForConfig, setSelectedTestForConfig] = useState(null);
  const [selectedConfigForEdit, setSelectedConfigForEdit] = useState(null);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [itemsRes, alertsRes, configsRes, testsRes] = await Promise.all([
        getInventoryItems(),
        getInventoryAlerts(),
        getReagentConfigs(),
        getAvailability()
      ]);
      setItems(itemsRes?.data || []);
      setAlerts(alertsRes?.data || []);
      setReagentConfigs(configsRes?.data || []);
      setAvailableTests(testsRes?.data || []);
    } catch (err) {
      console.error(err);
    } finally {
      setLoading(false);
    }
  };

  const handleGeneratePdf = async (type) => {
    if (isGeneratingPdf) return;

    setIsGeneratingPdf(true);
    try {
      const sessionString = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
      const session = sessionString ? JSON.parse(sessionString) : null;
      const technicianName = session?.fullName || session?.user?.fullName || 'Lab Technician';

      let payload = {
        reportType: type,
        technicianName: technicianName,
        labCategory: items[0]?.labCategory || 'GENERAL'
      };

      if (type === 'CONSUMPTION') {
        payload.fromDate = reportDates.from;
        payload.toDate = reportDates.to;
        payload.consumptionItems = consumptionReport.items || [];
      } else if (type === 'LOW_STOCK') {
        payload.lowStockItems = lowStockReport;
      } else if (type === 'EXPIRY') {
        payload.expiryItems = expiryReport;
      }

      const response = await generateInventoryPdf(payload);
      if (response.pdfUrl) {
        const fileUrl = `/api/lab/inventory/reports/file/${response.pdfUrl.replace('/inventory-reports/', '')}`;
        setGeneratedPdfs(prev => ({ ...prev, [type]: fileUrl }));
      } else {
        Swal.fire({
          icon: 'warning',
          title: 'Warning',
          text: 'Failed to generate report: No URL returned.',
          confirmButtonColor: '#061E8A'
        });
      }
    } catch (err) {
      console.error("PDF generation failed:", err);
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to generate professional PDF report. Check console for details.',
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setIsGeneratingPdf(false);
    }
  };

  const handleAddStock = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      quantity: parseFloat(formData.get('quantity')),
      batchNumber: formData.get('batchNumber'),
      notes: formData.get('notes')
    };
    try {
      await addStock(selectedItem.id, data);
      setAddStockModalOpen(false);
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to update stock: ' + (err.response?.data?.message || err.message),
        confirmButtonColor: '#061E8A'
      });
    }
  };

  const handleWastage = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      quantity: parseFloat(formData.get('quantity')),
      reason: formData.get('reason'),
      batchNumber: selectedItem.batchNumber
    };
    try {
      await logWastage(selectedItem.id, data);
      setWastageModalOpen(false);
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to log wastage: ' + (err.response?.data?.message || err.message),
        confirmButtonColor: '#061E8A'
      });
    }
  };

  const handleAddItem = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const data = {
      itemName: formData.get('itemName'),
      labCategory: items[0]?.labCategory || 'Pathology Lab',
      unit: formData.get('unit'),
      initialQuantity: parseFloat(formData.get('initialQuantity') || 0),
      minimumThreshold: parseFloat(formData.get('minimumThreshold')),
      reorderQuantity: parseFloat(formData.get('reorderQuantity') || 0),
      expiryDate: formData.get('expiryDate'),
      supplierName: formData.get('supplierName'),
      notes: formData.get('notes')
    };
    try {
      await addInventoryItem(data);
      setAddItemModalOpen(false);
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to add item: ' + (err.response?.data?.message || err.message),
        confirmButtonColor: '#061E8A'
      });
    }
  };

  const handleAddConfig = async (e) => {
    e.preventDefault();
    const formData = new FormData(e.target);

    let testCode, testName;
    if (selectedTestForConfig) {
      testCode = selectedTestForConfig.testCode;
      testName = selectedTestForConfig.testName;
    } else {
      const testId = parseInt(formData.get('testId'));
      const test = (availableTests || []).find(t => t.id === testId);
      if (!test) return Swal.fire({
        icon: 'warning',
        title: 'Warning',
        text: 'Please select a test',
        confirmButtonColor: '#061E8A'
      });
      testCode = test.testCode;
      testName = test.testName;
    }

    const data = {
      testCode,
      testName,
      itemId: parseInt(formData.get('itemId')),
      quantityPerTest: parseFloat(formData.get('quantityPerTest'))
    };

    try {
      if (selectedConfigForEdit) {
        await updateReagentConfig(selectedConfigForEdit.id, data);
      } else {
        await addReagentConfig(data);
      }
      setAddConfigModalOpen(false);
      setSelectedTestForConfig(null);
      setSelectedConfigForEdit(null);
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to save config: ' + (err.response?.data?.message || err.message),
        confirmButtonColor: '#061E8A'
      });
    }
  };

  const handleDeleteConfig = async (configId) => {
    const result = await Swal.fire({
      icon: 'question',
      title: 'Are you sure?',
      text: 'Are you sure you want to remove this reagent from the test?',
      showCancelButton: true,
      confirmButtonText: 'Yes',
      cancelButtonText: 'Cancel',
      confirmButtonColor: '#061E8A',
      cancelButtonColor: '#ef4444'
    });
    if (!result.isConfirmed) return;
    try {
      await deleteReagentConfig(configId);
      fetchData();
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to delete config',
        confirmButtonColor: '#061E8A'
      });
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const filteredItems = useMemo(() => {
    return items.filter(item =>
      item.itemName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.itemCode.toLowerCase().includes(searchTerm.toLowerCase())
    );
  }, [items, searchTerm]);

  const stats = useMemo(() => {
    const today = new Date();
    const thirtyDaysFromNow = new Date(today.getTime() + (30 * 24 * 60 * 60 * 1000));

    return {
      total: items.length,
      low: items.filter(i => i.status === 'LOW').length,
      critical: items.filter(i => i.status === 'CRITICAL').length,
      expiring: items.filter(i => i.expiryDate && new Date(i.expiryDate) <= thirtyDaysFromNow && new Date(i.expiryDate) > today).length
    };
  }, [items]);

  const testsWithConfigs = useMemo(() => {
    const testsMap = {};

    // Start with all available tests
    (availableTests || []).forEach(t => {
      testsMap[t.testCode] = {
        testCode: t.testCode,
        testName: t.testName,
        items: []
      };
    });

    // Add existing reagent configs
    (reagentConfigs || []).forEach(config => {
      if (!testsMap[config.testCode]) {
        testsMap[config.testCode] = {
          testCode: config.testCode,
          testName: config.testName,
          items: []
        };
      }
      testsMap[config.testCode].items.push(config);
    });

    return Object.values(testsMap)
      .filter(t => t.testCode !== 'PAT1001' && t.testName !== 'Biopsey')
      .sort((a, b) => a.testName.localeCompare(b.testName));
  }, [availableTests, reagentConfigs]);

  const handleAcknowledge = async (alertId) => {
    try {
      await acknowledgeAlert(alertId);
      setAlerts(prev => prev.filter(a => a.id !== alertId));
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to acknowledge alert',
        confirmButtonColor: '#061E8A'
      });
    }
  };

  const handleOpenHistory = async (item) => {
    setSelectedItem(item);
    setHistoryModalOpen(true);
    setLoading(true);
    try {
      const res = await getItemHistory(item.id);
      setHistory(res.data);
    } catch (err) {
      Swal.fire({
        icon: 'error',
        title: 'Error',
        text: 'Failed to fetch history',
        confirmButtonColor: '#061E8A'
      });
    } finally {
      setLoading(false);
    }
  };

  const StatusBadge = ({ status }) => {
    const colors = {
      SUFFICIENT: 'bg-green-100 text-green-700 font-bold',
      LOW: 'bg-orange-100 text-orange-700 font-bold',
      CRITICAL: 'bg-red-100 text-red-700 font-bold',
      EXPIRED: 'bg-gray-200 text-gray-600 font-bold',
      INACTIVE: 'bg-gray-100 text-gray-400 font-bold'
    };
    return (
      <span className={`px-2.5 py-0.5 rounded-full text-xs font-black uppercase tracking-tight ${colors[status] || 'bg-gray-100 text-gray-600'}`}>
        {status}
      </span>
    );
  };



  return (
    <div className="flex flex-col h-screen bg-[#F8F9FB] font-['Poppins',sans-serif]">
      <Navbar />
      <div className="flex flex-1 overflow-hidden">
        <Sidebar />
        <div className="flex-1 overflow-auto">
          <div className="p-6 max-w-7xl mx-auto space-y-6">

            {/* Page header and navigation tabs */}
            {/* Breadcrumb */}
            <div className="flex items-center gap-2 text-xs text-gray-400 font-medium mb-3">
              <Link to="/lab/dashboard" className="hover:text-[#061E8A] transition-colors">Dashboard</Link>
              <span>›</span>
              <span className="text-gray-600 font-semibold">Lab Inventory</span>
            </div>

            <div className="flex items-center justify-between mb-6">
              <div>
                <h1 className="text-2xl font-extrabold text-[#061E8A] tracking-tight flex items-center gap-2">
                  <Package className="text-[#061E8A]" size={26} />
                  Lab Inventory
                </h1>
                <p className="text-sm text-gray-400 font-medium mt-0.5">
                  Monitor reagents, supplies and equipment stock levels
                </p>
              </div>
              <div className="flex bg-white rounded-2xl shadow-sm border border-gray-100 p-1">
                {['Stock Overview', 'Alerts', 'Reagent Config', 'Reports'].map(tab => (
                  <button
                    key={tab}
                    onClick={() => setActiveTab(tab)}
                    className={`px-4 py-2 text-xs font-bold rounded-xl transition-all ${activeTab === tab ? 'bg-[#061E8A] text-white shadow-md shadow-blue-100' : 'text-gray-500 hover:text-gray-700'
                      }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {/* Stock overview tab content */}
            {activeTab === 'Stock Overview' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                {/* Stock statistics summary cards */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                  <StatCard icon={Package} label="Total Items" value={stats.total} borderClass="border-blue-300" iconBgClass="bg-blue-50" iconColorClass="text-[#061E8A]" />
                  <StatCard icon={AlertTriangle} label="Low Stock" value={stats.low} borderClass="border-orange-300" iconBgClass="bg-orange-50" iconColorClass="text-orange-500" />
                  <StatCard icon={XCircle} label="Critical" value={stats.critical} borderClass="border-red-300" iconBgClass="bg-red-50" iconColorClass="text-red-500" />
                  <StatCard icon={Clock} label="Expiring Soon" value={stats.expiring} borderClass="border-purple-300" iconBgClass="bg-purple-50" iconColorClass="text-purple-500" />
                </div>

                <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
                  <div className="p-6 border-b border-gray-50 flex flex-col md:flex-row md:items-center justify-between gap-4">
                    <div className="relative flex-1 max-w-md">
                      <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                      <input
                        type="text"
                        placeholder="Search items by name or code..."
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border-none rounded-xl text-sm font-medium focus:ring-2 focus:ring-[#061E8A]/20 outline-none"
                        value={searchTerm}
                        onChange={(e) => setSearchTerm(e.target.value)}
                      />
                    </div>
                    <button
                      onClick={() => setAddItemModalOpen(true)}
                      className="flex items-center gap-2 bg-[#061E8A] text-white px-5 py-2.5 rounded-xl text-sm font-bold shadow-lg shadow-blue-100 hover:bg-[#041357] active:scale-95 transition-all"
                    >
                      <Plus size={18} /> Add Item
                    </button>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead className="bg-[#061E8A] text-white">
                        <tr>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest rounded-tl-xl">Item Code</th>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest">Item Name</th>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest">Quantity</th>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest">Unit</th>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest text-center">Expiry Date</th>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest text-center">Status</th>
                          <th className="px-6 py-4 text-xs font-semibold text-white uppercase tracking-widest text-right rounded-tr-xl">Actions</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-50">
                        {loading ? (
                          [1, 2, 3, 4, 5].map(i => <SkeletonRow key={i} />)
                        ) : filteredItems.length > 0 ? (
                          filteredItems.map(item => (
                            <tr key={item.id} className="hover:bg-gray-50/50 transition-colors group">
                              <td className="px-6 py-4 font-mono text-xs font-bold text-[#061E8A]">{item.itemCode}</td>
                              <td className="px-6 py-4 font-bold text-gray-900 text-sm">{item.itemName}</td>
                              <td className="px-6 py-4 font-bold text-gray-900">{item.currentQuantity}</td>
                              <td className="px-6 py-4 text-xs font-bold text-gray-400 uppercase tracking-wider">{item.unit}</td>
                              <td className="px-6 py-4 text-center text-xs font-medium text-gray-500">
                                {item.expiryDate || 'N/A'}
                              </td>
                              <td className="px-6 py-4 text-center">
                                <StatusBadge status={item.status} />
                              </td>
                              <td className="px-6 py-4 text-right">
                                <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                                  <IconButton icon={PlusCircle} color="text-green-500 hover:bg-green-50" onClick={() => { setSelectedItem(item); setAddStockModalOpen(true); }} title="Add Stock" />
                                  <IconButton icon={Trash2} color="text-orange-500 hover:bg-orange-50" onClick={() => { setSelectedItem(item); setWastageModalOpen(true); }} title="Log Wastage" />
                                  <IconButton icon={History} color="text-blue-500 hover:bg-blue-50" onClick={() => handleOpenHistory(item)} title="View History" />
                                  <IconButton icon={Edit3} color="text-gray-500 hover:bg-gray-50" onClick={() => { setSelectedItem(item); setEditItemModalOpen(true); }} title="Edit" />
                                </div>
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan="7" className="px-6 py-12 text-center text-gray-400 font-bold italic">No items found</td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

            {/* Stock alerts tab content */}
            {activeTab === 'Alerts' && (
              <div className="space-y-4 animate-in fade-in duration-300">
                {(alerts || []).length > 0 ? (
                  (alerts || []).map(alert => (
                    <div key={alert.id} className="bg-white p-5 rounded-3xl shadow-sm border border-gray-100 flex items-center gap-5 group hover:border-blue-100 transition-all">
                      <div className={`p-4 rounded-2xl flex-shrink-0 ${alert.alertType === 'CRITICAL_STOCK' ? 'bg-red-50 text-red-500' :
                        alert.alertType === 'EXPIRED' ? 'bg-gray-100 text-gray-500' :
                          alert.alertType === 'LOW_STOCK' ? 'bg-orange-50 text-orange-500' : 'bg-purple-50 text-purple-500'
                        }`}>
                        {alert.alertType === 'CRITICAL_STOCK' ? <XCircle size={28} /> :
                          alert.alertType === 'EXPIRED' ? <TrendingDown size={28} /> :
                            alert.alertType === 'LOW_STOCK' ? <AlertTriangle size={28} /> : <Clock size={28} />}
                      </div>
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <h4 className="text-base font-black text-gray-900">{alert.itemName}</h4>
                          <span className="text-xs font-black bg-gray-50 text-gray-400 px-2 py-0.5 rounded uppercase tracking-wider">{alert.labCategory}</span>
                        </div>
                        <p className="text-sm font-medium text-gray-500 leading-relaxed">{alert.alertMessage}</p>
                      </div>
                      <button
                        onClick={() => handleAcknowledge(alert.id)}
                        className="px-5 py-2 text-sm font-bold text-gray-400 hover:text-[#061E8A] hover:bg-blue-50 rounded-xl transition-all"
                      >
                        Acknowledge
                      </button>
                    </div>
                  ))
                ) : (
                  <div className="bg-white p-12 rounded-[40px] shadow-sm border border-dashed border-gray-200 flex flex-col items-center justify-center text-center space-y-4">
                    <div className="p-6 bg-green-50 text-green-500 rounded-full">
                      <CheckCircle2 size={48} />
                    </div>
                    <div>
                      <h3 className="text-xl font-black text-gray-900">System Normal</h3>
                      <p className="text-gray-500 font-medium">All inventory levels are within acceptable thresholds.</p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Reagent configuration tab content */}
            {activeTab === 'Reagent Config' && (
              <div className="space-y-6 animate-in fade-in duration-300">
                <div className="bg-blue-50 border border-blue-200 p-4 rounded-2xl flex items-start gap-4">
                  <Info className="text-[#061E8A] mt-0.5" size={20} />
                  <p className="text-sm font-medium text-blue-700 leading-relaxed">
                    This configuration controls automatic stock deduction when a test is completed. Ensure units match between config and inventory for accurate tracking.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {(testsWithConfigs || []).length > 0 ? (
                    (testsWithConfigs || []).map(group => (
                      <div key={group.testCode} className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100 flex flex-col hover:border-[#061E8A]/30 transition-all group">
                        <div className="flex items-center justify-between mb-4 pb-4 border-b border-gray-50">
                          <div className="flex flex-col">
                            <h4 className="font-black text-gray-900">{group.testName}</h4>
                            <span className="text-xs font-black text-[#061E8A] uppercase tracking-wider">{group.testCode}</span>
                          </div>
                          <button
                            onClick={() => { setSelectedTestForConfig(group); setSelectedConfigForEdit(null); setAddConfigModalOpen(true); }}
                            className="p-2 bg-blue-50 text-[#061E8A] rounded-xl hover:bg-[#061E8A] hover:text-white transition-all shadow-sm"
                            title="Add Reagent"
                          >
                            <Plus size={20} />
                          </button>
                        </div>
                        <div className="space-y-3">
                          {group.items.length > 0 ? (
                            group.items.map(item => (
                              <div key={item.id} className="flex items-center justify-between text-sm bg-gray-50 p-3 rounded-2xl group/item hover:bg-blue-50/50 transition-all">
                                <div className="flex flex-col">
                                  <span className="text-gray-900 font-bold">{item.itemName}</span>
                                  <span className="text-xs font-black text-gray-400 uppercase">{item.quantityPerTest} {item.unit} per test</span>
                                </div>
                                <div className="flex items-center gap-1 opacity-0 group-hover/item:opacity-100 transition-opacity">
                                  <button
                                    onClick={() => { setSelectedConfigForEdit(item); setSelectedTestForConfig(group); setAddConfigModalOpen(true); }}
                                    className="p-1.5 text-gray-400 hover:text-blue-500 hover:bg-white rounded-lg transition-all"
                                  >
                                    <Edit3 size={14} />
                                  </button>
                                  <button
                                    onClick={() => handleDeleteConfig(item.id)}
                                    className="p-1.5 text-gray-400 hover:text-red-500 hover:bg-white rounded-lg transition-all"
                                  >
                                    <Trash2 size={14} />
                                  </button>
                                </div>
                              </div>
                            ))
                          ) : (
                            <div className="py-4 text-center text-xs font-bold text-gray-300 italic border-2 border-dashed border-gray-50 rounded-2xl">
                              No reagents configured
                            </div>
                          )}
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="col-span-full py-12 text-center text-gray-400 italic font-bold">
                      No tests found in your lab section.
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Lab reports tab content */}
            {activeTab === 'Reports' && (
              <div className="space-y-8 animate-in fade-in duration-300">
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                  <ReportCard
                    icon={TrendingDown}
                    title="Consumption"
                    description="View reagent usage over a time period."
                    onClick={() => { }}
                  >
                    <div className="space-y-3 mt-4">
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="date"
                          className="form-input-custom"
                          value={reportDates.from}
                          onChange={(e) => setReportDates({ ...reportDates, from: e.target.value })}
                        />
                        <input
                          type="date"
                          className="form-input-custom"
                          value={reportDates.to}
                          onChange={(e) => setReportDates({ ...reportDates, to: e.target.value })}
                        />
                      </div>
                      <button
                        onClick={async () => {
                          if (!reportDates.from || !reportDates.to) return Swal.fire({
                            icon: 'warning',
                            title: 'Warning',
                            text: 'Select date range',
                            confirmButtonColor: '#061E8A'
                          });
                          try {
                            const res = await getConsumptionReport(reportDates.from, reportDates.to);
                            setConsumptionReport(res.data);
                            // Clear other reports to avoid clutter
                            setLowStockReport([]);
                            setExpiryReport([]);
                          } catch (e) {
                            Swal.fire({
                              icon: 'error',
                              title: 'Error',
                              text: 'Failed to fetch report',
                              confirmButtonColor: '#061E8A'
                            });
                          }
                        }}
                        className="w-full py-3 bg-[#061E8A] text-white rounded-xl text-sm font-black shadow-lg shadow-blue-100 hover:bg-[#041357] transition-all"
                      >
                        Generate Report
                      </button>
                    </div>
                  </ReportCard>

                  <ReportCard
                    icon={AlertTriangle}
                    title="Low Stock"
                    description="Summary of all items below threshold."
                    onClick={() => { }}
                  >
                    <button
                      onClick={async () => {
                        try {
                          const res = await getLowStockReport();
                          setLowStockReport(res.data);
                          setConsumptionReport(null);
                          setExpiryReport([]);
                        } catch (e) {
                          Swal.fire({
                            icon: 'error',
                            title: 'Error',
                            text: 'Failed to fetch report',
                            confirmButtonColor: '#061E8A'
                          });
                        }
                      }}
                      className="w-full py-3 bg-[#061E8A] border border-gray-200 text-white rounded-xl text-sm font-black hover:bg-[#041357] transition-all mt-10"
                    >
                      Generate Report
                    </button>
                  </ReportCard>

                  <ReportCard
                    icon={Calendar}
                    title="Expiry Analysis"
                    description="Detailed view of upcoming expiries."
                    onClick={() => { }}
                  >
                    <button
                      onClick={async () => {
                        try {
                          const res = await getExpiryReport();
                          setExpiryReport(res.data);
                          setConsumptionReport(null);
                          setLowStockReport(null);
                        } catch (e) {
                          Swal.fire({
                            icon: 'error',
                            title: 'Error',
                            text: 'Failed to fetch report',
                            confirmButtonColor: '#061E8A'
                          });
                        }
                      }}
                      className="w-full py-3 bg-[#061E8A] text-white rounded-xl text-sm font-black shadow-lg shadow-blue-100 hover:bg-[#041357] transition-all mt-10"
                    >
                      Generate Report
                    </button>
                  </ReportCard>
                </div>

                {/* Display area for generated reports */}
                <div className="mt-8 space-y-6">
                  {consumptionReport && (
                    <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
                      <div className="flex justify-between items-center mb-6">
                        <div>
                          <h3 className="text-xl font-black text-gray-900">Inventory Consumption Report</h3>
                          <p className="text-xs font-bold text-gray-400">Period: {reportDates.from} to {reportDates.to}</p>
                        </div>
                        <button
                          onClick={() => handleGeneratePdf('CONSUMPTION')}
                          disabled={isGeneratingPdf}
                          className="flex items-center gap-2 px-6 py-2 bg-gray-900 text-white rounded-xl text-xs font-black shadow-lg hover:bg-black transition-all active:scale-95 disabled:opacity-50"
                        >
                          {isGeneratingPdf ? <RefreshCw className="animate-spin" size={14} /> : <FileText size={14} />}
                          {isGeneratingPdf ? "Generating..." : "Generate Professional PDF"}
                        </button>
                      </div>

                      {generatedPdfs.CONSUMPTION && (
                        <div className="mb-8 p-6 bg-blue-50/50 rounded-3xl border-2 border-dashed border-blue-100 animate-in zoom-in duration-300">
                          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                            <div className="flex items-center gap-4">
                              <div className="p-4 bg-white text-[#061E8A] rounded-2xl shadow-sm">
                                <FileText size={32} />
                              </div>
                              <div>
                                <h4 className="text-base font-black text-gray-900">Professional Consumption Report Ready</h4>
                                <p className="text-xs font-bold text-gray-500">The high-quality A4 PDF with branding has been generated.</p>
                              </div>
                            </div>
                            <div className="flex gap-3 w-full md:w-auto">
                              <button
                                onClick={() => window.open(generatedPdfs.CONSUMPTION, '_blank')}
                                className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#061E8A] text-white px-8 py-3 rounded-xl font-black text-xs shadow-lg shadow-blue-100 hover:bg-[#041357] transition-all active:scale-95"
                              >
                                <Printer size={14} /> View & Print PDF
                              </button>
                              <button
                                onClick={() => setGeneratedPdfs(prev => ({ ...prev, CONSUMPTION: null }))}
                                className="p-3 bg-white text-gray-400 hover:text-gray-600 rounded-xl transition-all"
                              >
                                <X size={18} />
                              </button>
                            </div>
                          </div>
                        </div>
                      )}
                      <div className="overflow-x-auto">
                        <table className="w-full">
                          <thead className="bg-[#061E8A] text-white">
                            <tr>
                              <th className="px-4 py-4 text-left text-xs font-semibold text-white uppercase tracking-widest rounded-tl-xl">Item</th>
                              <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest">Opening</th>
                              <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest">Added</th>
                              <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest">Consumed</th>
                              <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest">Wastage</th>
                              <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest rounded-tr-xl">Closing</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-gray-50">
                            {consumptionReport.items && consumptionReport.items.length > 0 ? (
                              consumptionReport.items.map((item, idx) => (
                                <tr key={idx} className="hover:bg-gray-50 transition-colors">
                                  <td className="px-4 py-4 text-sm font-bold text-gray-900">{item.itemName}</td>
                                  <td className="px-4 py-4 text-right text-sm font-bold text-gray-500">{item.openingQuantity}</td>
                                  <td className="px-4 py-4 text-right text-sm font-bold text-green-600">+{item.addedQuantity}</td>
                                  <td className="px-4 py-4 text-right text-sm font-bold text-blue-600">-{item.consumedQuantity}</td>
                                  <td className="px-4 py-4 text-right text-sm font-bold text-red-600">-{item.wastageQuantity}</td>
                                  <td className="px-4 py-4 text-right text-sm font-black text-[#061E8A]">{item.closingQuantity}</td>
                                </tr>
                              ))
                            ) : (
                              <tr>
                                <td colSpan="6" className="py-12 text-center text-gray-400 font-bold">
                                  No consumption data found for this period.
                                </td>
                              </tr>
                            )}
                          </tbody>
                        </table>
                      </div>
                      {consumptionReport.debugInfo && (
                        <div className="mt-4 p-4 bg-gray-50 rounded-2xl border border-dashed border-gray-200">
                          <p className="text-xs font-mono text-gray-400">
                            <strong>Diagnostic Info:</strong> {consumptionReport.debugInfo}
                          </p>
                        </div>
                      )}
                    </div>
                  )}

                  {lowStockReport && (
                    <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-black text-gray-900">Low Stock Summary</h3>
                        <button
                          onClick={() => handleGeneratePdf('LOW_STOCK')}
                          disabled={isGeneratingPdf || lowStockReport.length === 0}
                          className="flex items-center gap-2 px-6 py-2 bg-gray-900 text-white rounded-xl text-xs font-black shadow-lg hover:bg-black transition-all active:scale-95 disabled:opacity-50"
                        >
                          {isGeneratingPdf ? <RefreshCw className="animate-spin" size={14} /> : <FileText size={14} />}
                          {isGeneratingPdf ? "Generating..." : "Generate Professional PDF"}
                        </button>
                      </div>

                      {lowStockReport.length > 0 ? (
                        <>
                          {generatedPdfs.LOW_STOCK && (
                            <div className="mb-8 p-6 bg-blue-50/50 rounded-3xl border-2 border-dashed border-blue-100 animate-in zoom-in duration-300">
                              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                <div className="flex items-center gap-4">
                                  <div className="p-4 bg-white text-[#061E8A] rounded-2xl shadow-sm">
                                    <AlertTriangle size={32} />
                                  </div>
                                  <div>
                                    <h4 className="text-base font-black text-gray-900">Low Stock Summary Ready</h4>
                                    <p className="text-xs font-bold text-gray-500">The professional PDF for stock reordering is ready.</p>
                                  </div>
                                </div>
                                <div className="flex gap-3 w-full md:w-auto">
                                  <button
                                    onClick={() => window.open(generatedPdfs.LOW_STOCK, '_blank')}
                                    className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#061E8A] text-white px-8 py-3 rounded-xl font-black text-xs shadow-lg shadow-blue-100 hover:bg-[#041357] transition-all active:scale-95"
                                  >
                                    <Printer size={14} /> View & Print PDF
                                  </button>
                                  <button
                                    onClick={() => setGeneratedPdfs(prev => ({ ...prev, LOW_STOCK: null }))}
                                    className="p-3 bg-white text-gray-400 hover:text-gray-600 rounded-xl transition-all"
                                  >
                                    <X size={18} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead className="bg-[#061E8A] text-white">
                                <tr>
                                  <th className="px-4 py-4 text-left text-xs font-semibold text-white uppercase tracking-widest rounded-tl-xl">Item Name</th>
                                  <th className="px-4 py-4 text-center text-xs font-semibold text-white uppercase tracking-widest">Threshold</th>
                                  <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest">Current Qty</th>
                                  <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest rounded-tr-xl">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-50">
                                {lowStockReport.map((item, idx) => (
                                  <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                                    <td className="px-4 py-4 text-sm font-bold text-gray-900">{item.itemName}</td>
                                    <td className="px-4 py-4 text-center text-sm font-bold text-gray-500">{item.minimumThreshold} {item.unit}</td>
                                    <td className="px-4 py-4 text-right text-sm font-black text-red-600">{item.currentQuantity} {item.unit}</td>
                                    <td className="px-4 py-4 text-right">
                                      <span className="px-3 py-1 rounded-full text-xs font-black uppercase bg-red-100 text-red-600">Low Stock</span>
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        </>
                      ) : (
                        <div className="py-12 text-center">
                          <div className="w-16 h-16 bg-green-50 text-green-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 size={32} />
                          </div>
                          <h4 className="text-lg font-black text-gray-900">Stock Levels Healthy</h4>
                          <p className="text-sm text-gray-500 font-medium">No items are currently below their minimum threshold.</p>
                        </div>
                      )}
                    </div>
                  )}

                  {expiryReport && (
                    <div className="bg-white p-8 rounded-[32px] border border-gray-100 shadow-sm animate-in fade-in slide-in-from-top-4 duration-500">
                      <div className="flex justify-between items-center mb-6">
                        <h3 className="text-xl font-black text-gray-900">Expiry Analysis Report</h3>
                        <button
                          onClick={() => handleGeneratePdf('EXPIRY')}
                          disabled={isGeneratingPdf || expiryReport.length === 0}
                          className="flex items-center gap-2 px-6 py-2 bg-gray-900 text-white rounded-xl text-xs font-black shadow-lg hover:bg-black transition-all active:scale-95 disabled:opacity-50"
                        >
                          {isGeneratingPdf ? <RefreshCw className="animate-spin" size={14} /> : <FileText size={14} />}
                          {isGeneratingPdf ? "Generating..." : "Generate Professional PDF"}
                        </button>
                      </div>

                      {expiryReport.length > 0 ? (
                        <>
                          {generatedPdfs.EXPIRY && (
                            <div className="mb-8 p-6 bg-blue-50/50 rounded-3xl border-2 border-dashed border-blue-100 animate-in zoom-in duration-300">
                              <div className="flex flex-col md:flex-row items-center justify-between gap-6">
                                <div className="flex items-center gap-4">
                                  <div className="p-4 bg-white text-[#061E8A] rounded-2xl shadow-sm">
                                    <Calendar size={32} />
                                  </div>
                                  <div>
                                    <h4 className="text-base font-black text-gray-900">Expiry Analysis Ready</h4>
                                    <p className="text-xs font-bold text-gray-500">The professional report for expiring items is ready.</p>
                                  </div>
                                </div>
                                <div className="flex gap-3 w-full md:w-auto">
                                  <button
                                    onClick={() => window.open(generatedPdfs.EXPIRY, '_blank')}
                                    className="flex-1 md:flex-none flex items-center justify-center gap-2 bg-[#061E8A] text-white px-8 py-3 rounded-xl font-black text-xs shadow-lg shadow-blue-100 hover:bg-[#041357] transition-all active:scale-95"
                                  >
                                    <Printer size={14} /> View & Print PDF
                                  </button>
                                  <button
                                    onClick={() => setGeneratedPdfs(prev => ({ ...prev, EXPIRY: null }))}
                                    className="p-3 bg-white text-gray-400 hover:text-gray-600 rounded-xl transition-all"
                                  >
                                    <X size={18} />
                                  </button>
                                </div>
                              </div>
                            </div>
                          )}
                          <div className="overflow-x-auto">
                            <table className="w-full">
                              <thead className="bg-[#061E8A] text-white">
                                <tr>
                                  <th className="px-4 py-4 text-left text-xs font-semibold text-white uppercase tracking-widest rounded-tl-xl">Item Name</th>
                                  <th className="px-4 py-4 text-center text-xs font-semibold text-white uppercase tracking-widest">Batch Number</th>
                                  <th className="px-4 py-4 text-center text-xs font-semibold text-white uppercase tracking-widest">Expiry Date</th>
                                  <th className="px-4 py-4 text-center text-xs font-semibold text-white uppercase tracking-widest">Days Remaining</th>
                                  <th className="px-4 py-4 text-right text-xs font-semibold text-white uppercase tracking-widest rounded-tr-xl">Status</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-gray-50">
                                {expiryReport.map((item, idx) => {
                                  const days = Math.ceil((new Date(item.expiryDate) - new Date()) / (1000 * 60 * 60 * 24));
                                  return (
                                    <tr key={idx} className="hover:bg-gray-50/50 transition-colors">
                                      <td className="px-4 py-4 text-sm font-bold text-gray-900">{item.itemName}</td>
                                      <td className="px-4 py-4 text-center text-sm font-bold text-gray-500">{item.batchNumber || 'N/A'}</td>
                                      <td className="px-4 py-4 text-center text-sm font-bold text-gray-900">{new Date(item.expiryDate).toLocaleDateString()}</td>
                                      <td className={`px-4 py-4 text-center text-sm font-black ${days <= 30 ? 'text-red-500' : 'text-orange-500'}`}>{days} days</td>
                                      <td className="px-4 py-4 text-right">
                                        <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${days <= 0 ? 'bg-red-100 text-red-600' : 'bg-orange-100 text-orange-600'}`}>
                                          {days <= 0 ? 'Expired' : 'Expiring Soon'}
                                        </span>
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </>
                      ) : (
                        <div className="py-12 text-center">
                          <div className="w-16 h-16 bg-blue-50 text-blue-500 rounded-full flex items-center justify-center mx-auto mb-4">
                            <CheckCircle2 size={32} />
                          </div>
                          <h4 className="text-lg font-black text-gray-900">No Expiring Items</h4>
                          <p className="text-sm text-gray-500 font-medium">All items have a shelf life longer than 60 days.</p>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

          </div>
        </div>
      </div>

      {/* MODALS */}
      <Modal isOpen={isAddItemModalOpen} title="Add New Inventory Item" onClose={() => setAddItemModalOpen(false)}>
        <form className="space-y-4" onSubmit={handleAddItem}>
          <FormGroup label="Item Name*" icon={FileText}>
            <input name="itemName" type="text" className="form-input-custom" placeholder="e.g. Diluent Solution" required />
          </FormGroup>
          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Unit*" icon={Package}>
              <select name="unit" className="form-input-custom">
                <option value="ml">ml</option>
                <option value="units">units</option>
                <option value="strips">strips</option>
                <option value="boxes">boxes</option>
                <option value="vials">vials</option>
                <option value="plates">plates</option>
                <option value="tubes">tubes</option>
                <option value="slides">slides</option>
              </select>
            </FormGroup>
            <FormGroup label="Initial Qty" icon={TrendingDown}>
              <input name="initialQuantity" type="number" step="0.01" className="form-input-custom" defaultValue="0" />
            </FormGroup>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <FormGroup label="Min Threshold*" icon={AlertTriangle}>
              <input name="minimumThreshold" type="number" step="0.01" className="form-input-custom" required />
            </FormGroup>
            <FormGroup label="Reorder Qty" icon={RefreshCw}>
              <input name="reorderQuantity" type="number" step="0.01" className="form-input-custom" />
            </FormGroup>
          </div>
          <FormGroup label="Expiry Date" icon={Calendar}>
            <input name="expiryDate" type="date" className="form-input-custom" />
          </FormGroup>
          <FormGroup label="Supplier Name" icon={Package}>
            <input name="supplierName" type="text" className="form-input-custom" />
          </FormGroup>
          <button type="submit" className="w-full py-4 bg-[#061E8A] text-white rounded-2xl font-black shadow-lg shadow-blue-100 hover:bg-[#041357] transition-all mt-4">Save Item</button>
        </form>
      </Modal>

      <Modal isOpen={isAddStockModalOpen} title={`Add Stock: ${selectedItem?.itemName}`} onClose={() => setAddStockModalOpen(false)}>
        <form className="space-y-4" onSubmit={handleAddStock}>
          <FormGroup label="Quantity to Add*" icon={PlusCircle}>
            <input name="quantity" type="number" step="0.01" className="form-input-custom" required />
          </FormGroup>
          <FormGroup label="Batch Number" icon={FileText}>
            <input name="batchNumber" type="text" className="form-input-custom" />
          </FormGroup>
          <FormGroup label="Notes" icon={Edit3}>
            <textarea name="notes" className="form-input-custom h-20 resize-none" />
          </FormGroup>
          <button type="submit" className="w-full py-4 bg-green-500 text-white rounded-2xl font-black shadow-lg shadow-green-100 hover:bg-green-600 transition-all mt-4">Update Stock</button>
        </form>
      </Modal>

      <Modal isOpen={isWastageModalOpen} title={`Log Wastage: ${selectedItem?.itemName}`} onClose={() => setWastageModalOpen(false)}>
        <form className="space-y-4" onSubmit={handleWastage}>
          <FormGroup label="Quantity Wasted*" icon={TrendingDown}>
            <input name="quantity" type="number" step="0.01" className="form-input-custom" required />
          </FormGroup>
          <FormGroup label="Reason*" icon={XCircle}>
            <select name="reason" className="form-input-custom" required>
              <option value="EXPIRED">Expired</option>
              <option value="DAMAGED">Damaged</option>
              <option value="CONTAMINATED">Contaminated</option>
              <option value="SPILLAGE">Spillage</option>
              <option value="OTHER">Other</option>
            </select>
          </FormGroup>
          <button type="submit" className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black shadow-lg shadow-orange-100 hover:bg-orange-600 transition-all mt-4">Log Wastage</button>
        </form>
      </Modal>

      <Modal isOpen={isAddConfigModalOpen} title={selectedConfigForEdit ? "Edit Reagent Usage" : "Add Reagent Usage"} onClose={() => { setAddConfigModalOpen(false); setSelectedTestForConfig(null); setSelectedConfigForEdit(null); }}>
        <form className="space-y-4" onSubmit={handleAddConfig}>
          {selectedTestForConfig ? (
            <div className="bg-blue-50 p-4 rounded-2xl border border-blue-100 mb-2">
              <p className="text-xs font-black text-[#061E8A] uppercase tracking-widest mb-1">Target Lab Test</p>
              <h5 className="text-sm font-black text-gray-900">{selectedTestForConfig.testName}</h5>
              <p className="text-xs font-bold text-gray-400">{selectedTestForConfig.testCode}</p>
            </div>
          ) : (
            <FormGroup label="Lab Test*" icon={Beaker}>
              <select name="testId" className="form-input-custom" required>
                <option value="">Select a Test</option>
                {(availableTests || []).map(t => (
                  <option key={t.id} value={t.id}>{t.testName} ({t.testCode})</option>
                ))}
              </select>
            </FormGroup>
          )}

          <FormGroup label="Inventory Item (Reagent)*" icon={Package}>
            <select name="itemId" className="form-input-custom" required defaultValue={selectedConfigForEdit?.itemId}>
              <option value="">Select an item</option>
              {(items || []).map(i => <option key={i.id} value={i.id}>{i.itemName} ({i.unit})</option>)}
            </select>
          </FormGroup>
          <FormGroup label="Usage per Test*" icon={TrendingDown}>
            <input
              name="quantityPerTest"
              type="number"
              step="0.001"
              className="form-input-custom"
              placeholder="e.g. 0.05"
              required
              defaultValue={selectedConfigForEdit?.quantityPerTest}
            />
          </FormGroup>
          <button type="submit" className="w-full py-4 bg-black text-white rounded-2xl font-black shadow-lg hover:bg-gray-800 transition-all mt-4">
            {selectedConfigForEdit ? "Update Configuration" : "Save Configuration"}
          </button>
        </form>
      </Modal>

      <Modal isOpen={isHistoryModalOpen} title={`History: ${selectedItem?.itemName}`} onClose={() => setHistoryModalOpen(false)}>
        <div className="space-y-4">
          {loading ? <div className="text-center py-8"><div className="animate-spin h-6 w-6 border-2 border-[#061E8A] rounded-full mx-auto"></div></div> : (
            <div className="overflow-hidden rounded-2xl border border-gray-100">
              <table className="w-full text-xs">
                <thead className="bg-[#061E8A] text-white">
                  <tr>
                    <th className="p-3 text-left font-semibold text-white uppercase tracking-widest rounded-tl-xl">Date</th>
                    <th className="p-3 text-left font-semibold text-white uppercase tracking-widest">Type</th>
                    <th className="p-3 text-left font-semibold text-white uppercase tracking-widest">Change</th>
                    <th className="p-3 text-left font-semibold text-white uppercase tracking-widest rounded-tr-xl">After</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50">
                  {(history || []).map(tx => (
                    <tr key={tx.id} className="hover:bg-gray-50 transition-colors">
                      <td className="p-3 font-medium text-gray-500">{new Date(tx.performedAt).toLocaleDateString()}</td>
                      <td className="p-3 font-bold">{tx.transactionType}</td>
                      <td className={`p-3 font-black ${tx.quantityChanged > 0 ? 'text-green-500' : 'text-red-500'}`}>{tx.quantityChanged > 0 ? '+' : ''}{tx.quantityChanged}</td>
                      <td className="p-3 font-bold text-gray-900">{tx.quantityAfter}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Modal>

    </div>
  );
}

const StatCard = ({ icon: Icon, label, value, borderClass, iconBgClass, iconColorClass }) => (
  <div className={`bg-white p-5 rounded-3xl shadow-sm border ${borderClass} flex items-center gap-5`}>
    <div className={`p-4 rounded-2xl ${iconBgClass} ${iconColorClass}`}>
      <Icon size={24} />
    </div>
    <div>
      <p className="text-xs font-black text-gray-400 uppercase tracking-widest leading-none mb-1">{label}</p>
      <h3 className="text-2xl font-black text-gray-900 tracking-tighter">{value}</h3>
    </div>
  </div>
);

const IconButton = ({ icon: Icon, color, onClick, title }) => (
  <button
    onClick={onClick}
    title={title}
    className={`p-2 rounded-lg transition-all ${color}`}
  >
    <Icon size={16} />
  </button>
);

const ReportCard = ({ icon: Icon, title, description, children }) => (
  <div className="bg-white p-6 rounded-[32px] shadow-sm border border-gray-100 flex flex-col h-full hover:border-[#061E8A]/30 transition-all group">
    <div className="p-4 bg-gray-50 text-gray-400 rounded-2xl w-fit group-hover:bg-[#061E8A] group-hover:text-white transition-all mb-4">
      <Icon size={28} />
    </div>
    <h3 className="text-lg font-black text-gray-900 mb-1">{title}</h3>
    <p className="text-sm font-medium text-gray-500 leading-snug flex-1">{description}</p>
    {children}
  </div>
);

const FormGroup = ({ label, icon: Icon, children }) => (
  <div className="space-y-1.5">
    <label className="text-xs font-black text-gray-400 uppercase tracking-widest flex items-center gap-2 px-1">
      <Icon size={12} className="text-[#061E8A]" /> {label}
    </label>
    {children}
  </div>
);
