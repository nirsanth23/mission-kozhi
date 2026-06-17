import React, { useRef, useState, useEffect } from 'react';
import { 
  AlertTriangle, Plus, Search, ChevronDown, QrCode, 
  ArrowUpRight, RefreshCw, FileText, Calendar, Download, 
  Activity, Clock, Box, ShieldAlert, History, X
} from 'lucide-react';
import { getAuthHeaders } from '../services/receptionistService';

const Inventory = () => {
  const [selectedDate, setSelectedDate] = useState('');
  const [showDateInput, setShowDateInput] = useState(false);
  const [showModal, setShowModal] = useState(false);
  const [newItemName, setNewItemName] = useState('');
  const [newQuantity, setNewQuantity] = useState('');
  const [newUnit, setNewUnit] = useState('Units');
  const [newDepartment, setNewDepartment] = useState('ER / Trauma');
  const [formError, setFormError] = useState('');

  const [batches, setBatches] = useState([]);
  const [requisitions, setRequisitions] = useState([]);
  const [movements, setMovements] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  const getMovementIcon = (type) => {
    if (type === 'Transfer') {
      return (
        <svg width="21" height="17" viewBox="0 0 21 17" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 text-[#D8E2FF]">
          <rect x="14" y="0.5" width="6" height="6" rx="1" fill="currentColor" />
          <rect x="14" y="10.5" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none" />
          <path d="M14 13.5H10C6 13.5 6 3.5 10 3.5H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M9.5 1L12 3.5L9.5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      );
    }
    return (
      <svg width="21" height="17" viewBox="0 0 21 17" fill="none" xmlns="http://www.w3.org/2000/svg" className="shrink-0 text-[#D8E2FF]">
        <rect x="14" y="0.5" width="6" height="6" rx="1" stroke="currentColor" strokeWidth="1.5" fill="none" />
        <rect x="14" y="10.5" width="6" height="6" rx="1" fill="currentColor" />
        <path d="M14 3.5H10C6 3.5 6 13.5 10 13.5H12" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M9.5 11L12 13.5L9.5 16" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  };

  const fetchData = async () => {
    setIsLoading(true);
    try {
      // 1. Fetch inventory items
      const itemsRes = await fetch('/api/receptionist/inventory/items', {
        headers: getAuthHeaders()
      });
      if (itemsRes.ok) {
        const itemsData = await itemsRes.json();
        setBatches(itemsData.map(item => ({
          name: item.name,
          lot: item.lot,
          expiry: item.expiryDate,
          qty: item.quantity.toLocaleString('en-US'),
          status: item.status
        })));
      }

      // 2. Fetch requisitions
      const reqRes = await fetch('/api/receptionist/inventory/requisitions', {
        headers: getAuthHeaders()
      });
      if (reqRes.ok) {
        const reqData = await reqRes.json();
        setRequisitions(reqData.map(req => ({
          id: req.itemIdString,
          name: req.itemName,
          quantity: req.quantity,
          department: req.department,
          status: req.status
        })));
      }

      // 3. Fetch movements
      const moveRes = await fetch('/api/receptionist/inventory/movements', {
        headers: getAuthHeaders()
      });
      if (moveRes.ok) {
        const moveData = await moveRes.json();
        setMovements(moveData.map(move => ({
          type: move.type,
          name: move.itemName,
          source: move.source,
          destination: move.destination
        })));
      }
    } catch (err) {
      console.error("Error fetching inventory data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const getBatchAsDDMMYYYY = (dateStr) => {
    const months = {
      Jan: '01', Feb: '02', Mar: '03', Apr: '04', May: '05', Jun: '06',
      Jul: '07', Aug: '08', Sep: '09', Oct: '10', Nov: '11', Dec: '12'
    };
    const parts = dateStr.split(' ');
    if (parts.length === 3) {
      const day = parts[0].padStart(2, '0');
      const month = months[parts[1]];
      const year = parts[2];
      return `${day}/${month}/${year}`; // DD/MM/YYYY
    }
    return '';
  };

  const handleDateInputChange = (e) => {
    let value = e.target.value.replace(/\D/g, ''); // Remove non-digits
    if (value.length > 8) {
      value = value.slice(0, 8);
    }

    let formatted = '';
    if (value.length > 0) {
      formatted += value.slice(0, 2);
    }
    if (value.length > 2) {
      formatted += '/' + value.slice(2, 4);
    }
    if (value.length > 4) {
      formatted += '/' + value.slice(4, 8);
    }

    setSelectedDate(formatted);
  };

  const handleExportPDF = () => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const rowsHtml = filteredBatches.map(batch => {
      let statusColorClass = 'status-stable';
      if (batch.status === 'NEAR EXPIRY') statusColorClass = 'status-near-expiry';
      if (batch.status === 'RESTOCK SOON') statusColorClass = 'status-restock-soon';

      return `
        <tr>
          <td style="font-family: monospace; font-weight: bold; color: #454652;">${batch.lot}</td>
          <td style="font-weight: 500;">${batch.name}</td>
          <td>${batch.expiry}</td>
          <td>${batch.qty}</td>
          <td class="status ${statusColorClass}">${batch.status}</td>
        </tr>
      `;
    }).join('');

    const htmlContent = `
      <html>
        <head>
          <title>Batch & Expiry Ledger Report</title>
          <style>
            body {
              font-family: 'Inter', -apple-system, sans-serif;
              color: #0b1c30;
              margin: 40px;
              line-height: 1.6;
            }
            .header {
              border-bottom: 2px solid #061e8a;
              padding-bottom: 15px;
              margin-bottom: 30px;
            }
            .hospital-name {
              font-size: 24px;
              font-weight: 800;
              color: #061e8a;
              margin: 0;
            }
            .report-title {
              font-size: 18px;
              font-weight: 600;
              color: #454652;
              margin: 5px 0 0 0;
            }
            .meta-grid {
              display: grid;
              grid-template-columns: 1fr 1fr;
              gap: 10px;
              margin-bottom: 30px;
              font-size: 13px;
              color: #454652;
              background-color: #f8fafc;
              padding: 15px;
              border-radius: 8px;
              border: 1px solid #eff4ff;
            }
            table {
              width: 100%;
              border-collapse: collapse;
              margin-top: 10px;
            }
            th {
              background-color: #061e8a;
              color: white;
              font-weight: 600;
              text-align: left;
              padding: 12px;
              font-size: 13px;
              text-transform: uppercase;
            }
            td {
              padding: 12px;
              font-size: 14px;
              border-bottom: 1px solid #eff4ff;
            }
            tr:nth-child(even) td {
              background-color: #f8fafc;
            }
            .status {
              font-weight: bold;
              font-size: 13px;
            }
            .status-stable { color: #16a34a; }
            .status-near-expiry { color: #ba1a1a; }
            .status-restock-soon { color: #061e8a; }
            .footer {
              margin-top: 50px;
              border-top: 1px solid #eff4ff;
              padding-top: 15px;
              font-size: 11px;
              color: #94a3b8;
              text-align: center;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1 class="hospital-name">Healing Nest Care</h1>
            <h2 class="report-title">Batch & Expiry Ledger Report</h2>
          </div>
          
          <div class="meta-grid">
            <div><strong>Generated At:</strong> ${new Date().toLocaleString()}</div>
            <div><strong>Total Batches:</strong> ${filteredBatches.length}</div>
            <div><strong>Filter Date:</strong> ${selectedDate ? selectedDate : 'All'}</div>
            <div><strong>Department:</strong> Central Pharmacy</div>
          </div>

          <table>
            <thead>
              <tr>
                <th>Lot Number</th>
                <th>Item Name</th>
                <th>Expiry Date</th>
                <th>Quantity</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              ${rowsHtml}
            </tbody>
          </table>

          <div class="footer">
            Healing Nest Care System &copy; 2026. This is a computer-generated inventory statement.
          </div>

          <script>
            window.onload = function() {
              window.print();
              window.onafterprint = function() {
                window.close();
              };
            }
          </script>
        </body>
      </html>
    `;

    printWindow.document.open();
    printWindow.document.write(htmlContent);
    printWindow.document.close();
  };
  const resetForm = () => {
    setNewItemName('');
    setNewQuantity('');
    setNewUnit('Units');
    setNewDepartment('ER / Trauma');
    setFormError('');
  };

  const handleRaiseRequisition = async (e) => {
    e.preventDefault();
    if (!newItemName.trim()) {
      setFormError('Please enter an item name.');
      return;
    }
    const qty = parseInt(newQuantity, 10);
    if (isNaN(qty) || qty <= 0) {
      setFormError('Please enter a valid quantity greater than 0.');
      return;
    }

    try {
      const payload = {
        itemName: newItemName.trim(),
        quantity: `${qty} ${newUnit}`,
        department: newDepartment,
        status: 'PENDING'
      };

      const res = await fetch('/api/receptionist/inventory/requisitions', {
        method: 'POST',
        headers: {
          ...getAuthHeaders(),
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        fetchData();
        setShowModal(false);
        resetForm();
      } else {
        setFormError('Failed to submit requisition.');
      }
    } catch (err) {
      console.error("Error creating requisition:", err);
      setFormError('An error occurred. Please try again.');
    }
  };

  const filteredBatches = selectedDate
    ? batches.filter(batch => {
        const query = selectedDate.trim();
        const formattedDate = getBatchAsDDMMYYYY(batch.expiry);
        return formattedDate.includes(query);
      })
    : batches;

  const alerts = batches.filter(batch => 
    batch.status === 'LOW STOCK' || batch.status === 'NEAR EXPIRY' || batch.status === 'NEAR EXPIRES'
  );

  const getStatusBadge = (status) => {
    switch (status) {
      case 'PENDING':
        return 'bg-[#061E8A]/10 text-[#061E8A] border-[#061E8A]/20';
      case 'APPROVED':
        return 'bg-[#22C55E]/10 text-[#16A34A] border-[#22C55E]/20';
      case 'REJECTED':
        return 'bg-[#BA1A1A]/10 text-[#BA1A1A] border-[#BA1A1A]/20';
      default:
        return 'bg-gray-50 text-gray-600 border-gray-200';
    }
  };

  const getLedgerStatusColor = (status) => {
    switch (status) {
      case 'STABLE':
        return 'text-[#16A34A]';
      case 'NEAR EXPIRY':
      case 'NEAR EXPIRES':
        return 'text-[#BA1A1A]';
      case 'RESTOCK SOON':
      case 'LOW STOCK':
        return 'text-[#061E8A]';
      default:
        return 'text-[#454652]';
    }
  };

  return (
    <div className="flex flex-col gap-6 h-full px-8 py-6 bg-[#F8FAFC] overflow-y-auto font-['Inter',sans-serif] text-left">
      {/* Header */}
      <div className="flex items-center justify-between shrink-0">
        <div>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] font-['Inter',sans-serif] mb-2">Sourcing & Inventory</h1>
          <p className="text-sm text-gray-500">Manage medical supplies, requisitions, and stock movements.</p>
        </div>
        <button 
          onClick={() => {
            resetForm();
            setShowModal(true);
          }}
          className="px-6 py-3 rounded-[8px] flex items-center justify-center gap-2 bg-[#061E8A] text-white hover:bg-[#04135e] font-semibold text-[14px] leading-[20px] shadow-sm transition-all active:scale-95 cursor-pointer"
        >
          <Plus size={14} strokeWidth={2.5} className="w-[14px] h-[14px]" />
          <span>Raise Requisition</span>
        </button>
      </div>

      {/* Dashboard Grid */}
      <div className="grid grid-cols-12 gap-6 shrink-0">
        {/* Left Column: Alerts & Requisitions */}
        <div className="col-span-12 lg:col-span-8 flex flex-col gap-6">
          {/* Critical Alerts */}
          <div className="w-full bg-white p-6 rounded-[12px] border-[1px] border-[#C5C5D4] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] h-[176px] flex flex-col justify-between">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <AlertTriangle className="text-[#BA1A1A] w-[22px] h-[19px]" />
                <h3 className="font-semibold text-[#0B1C30] text-[20px] leading-[28px]">Critical Alerts</h3>
              </div>
              <span className="text-[12px] text-gray-400 font-semibold">{alerts.length} {alerts.length === 1 ? 'Item' : 'Items'} requiring attention</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {isLoading ? (
                <div className="col-span-2 flex items-center justify-center h-[82px] text-gray-400 text-sm">
                  Loading alerts...
                </div>
              ) : alerts.length === 0 ? (
                <div className="col-span-2 flex items-center justify-center h-[82px] rounded-[8px] border-[1px] border-dashed border-gray-200 bg-gray-50/50 text-gray-500 text-sm font-medium">
                  No critical alerts at this time. All stock levels and expiries are stable.
                </div>
              ) : (
                alerts.slice(0, 2).map((alert, idx) => (
                  <div key={idx} className="flex items-center gap-4 p-4 h-[82px] rounded-[8px] border-[1px] border-[#BA1A1A]/20 bg-[#FFDAD6]/30 animate-in fade-in duration-200">
                    <div className="h-[48px] w-[48px] rounded-[8px] bg-[#BA1A1A]/10 flex items-center justify-center text-[#BA1A1A] shrink-0">
                      {alert.status === 'LOW STOCK' ? (
                        <svg width="20" height="16" viewBox="0 0 20 16" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="w-[20px] h-[16px]">
                          <path d="M7 2H4a3 3 0 0 0-3 3v2a3 3 0 0 0 3 3h3" />
                          <path d="M5 8l2 2l-2 2" />
                          <path d="M11 2h8M11 7h8M11 12h8" />
                        </svg>
                      ) : (
                        <History className="w-[18px] h-[18px]" />
                      )}
                    </div>
                    <div className="flex flex-col min-w-0">
                      <p className="font-normal text-[#0B1C30] text-[16px] leading-[24px] truncate">{alert.name}</p>
                      <p className="text-[12px] font-bold leading-[16px] text-[#BA1A1A] uppercase mt-0.5">
                        {alert.status === 'LOW STOCK' ? `LOW STOCK: ${alert.qty} LEFT` : 'NEAR EXPIRY'}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>

          {/* Recent Requisitions */}
          <div className="w-full bg-white rounded-[12px] border-[1px] border-[#C5C5D4] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] overflow-hidden flex flex-col justify-between">
            <div className="flex items-center justify-between p-6 pb-4">
              <h3 className="font-semibold text-[20px] leading-[28px] text-[#0B1C30]">Recent Requisitions</h3>
              <button className="text-[16px] font-normal leading-[24px] text-[#061E8A] hover:underline cursor-pointer bg-transparent border-none p-0">View All History</button>
            </div>

            <div className="overflow-x-auto w-full">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white text-[14px] font-semibold">
                    <th className="px-6 py-3.5 text-left font-semibold text-white">ID</th>
                    <th className="px-6 py-3.5 text-left font-semibold text-white">Item Name</th>
                    <th className="px-6 py-3.5 text-center font-semibold text-white">Quantity</th>
                    <th className="px-6 py-3.5 text-left font-semibold text-white">Department</th>
                    <th className="px-6 py-3.5 text-center font-semibold text-white">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C5C5D4]/50 text-[13px] text-gray-700">
                  {isLoading ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                        Loading requisitions...
                      </td>
                    </tr>
                  ) : requisitions.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="px-6 py-8 text-center text-sm text-gray-500 font-medium">
                        No requisitions found.
                      </td>
                    </tr>
                  ) : (
                    requisitions.map((req, index) => (
                      <tr key={index} className="hover:bg-gray-50/50 transition-colors">
                        <td className="px-6 py-4 font-mono font-normal text-[14px] leading-[20px] text-[#454652]">{req.id}</td>
                        <td className="px-6 py-4 font-normal text-[16px] leading-[24px] text-[#0B1C30]">{req.name}</td>
                        <td className="px-6 py-4 text-center font-normal text-[16px] leading-[24px] text-[#0B1C30]">{req.quantity}</td>
                        <td className="px-6 py-4 font-normal text-[16px] leading-[24px] text-[#454652]">{req.department}</td>
                        <td className="px-6 py-4 text-center">
                          <span className={`inline-flex items-center justify-center h-[25px] px-3 rounded-full border text-[12px] font-bold leading-none ${getStatusBadge(req.status)}`}>
                            {req.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right Column: Stock Search & Recent Movements */}
        <div className="col-span-12 lg:col-span-4 flex flex-col gap-6">
          {/* Stock Search */}
          <div className="w-full bg-white p-6 rounded-[12px] border-[1px] border-[#C5C5D4] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] h-[258px] flex flex-col justify-between">
            <h3 className="font-semibold text-[#0B1C30] text-[20px] leading-[28px]">Stock Search</h3>
            
            <div className="space-y-4">
              {/* Warehouse Selector */}
              <div className="relative h-[46px]">
                <select className="w-full h-full bg-[#EFF4FF] border-[1px] border-[#C5C5D4] rounded-[8px] pl-4 pr-10 font-normal text-[14px] leading-[20px] text-[#0B1C30] outline-none appearance-none cursor-pointer">
                  <option>Main Pharmacy Warehouse</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0B1C30] pointer-events-none" size={16} />
              </div>

              {/* Category Selector */}
              <div className="relative h-[46px]">
                <select className="w-full h-full bg-[#EFF4FF] border-[1px] border-[#C5C5D4] rounded-[8px] pl-4 pr-10 font-normal text-[14px] leading-[20px] text-[#0B1C30] outline-none appearance-none cursor-pointer">
                  <option>All Categories</option>
                </select>
                <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-[#0B1C30] pointer-events-none" size={16} />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <span className="font-medium text-[12px] leading-[16px] text-[#454652]">Global Inventory Coverage</span>
                <span className="font-semibold text-[12px] leading-[16px] text-[#061E8A]">92%</span>
              </div>
              <div className="w-full h-2 bg-[#EFF4FF] rounded-full overflow-hidden">
                <div className="h-full bg-[#061E8A] rounded-full" style={{ width: '92%' }}></div>
              </div>
            </div>
          </div>

          {/* Recent Movements */}
          <div className="w-full bg-[#061E8A] p-6 rounded-[12px] shadow-[0px_2px_4px_-2px_rgba(0,0,0,0.1),_0px_4px_6px_-1px_rgba(0,0,0,0.1)] h-[200px] flex flex-col justify-between relative overflow-hidden group">
            {/* Background package watermark decoration */}
            <div className="absolute right-[-45px] bottom-[-35px] text-white/5 pointer-events-none transition-transform duration-500 group-hover:scale-110">
              <Box size={160} strokeWidth={1} />
            </div>

            <h3 className="font-semibold text-[20px] leading-[28px] text-white z-10">Recent Movements</h3>

            <div className="flex flex-col gap-4 relative z-10">
              {isLoading ? (
                <p className="text-white/60 text-sm">Loading movements...</p>
              ) : movements.length === 0 ? (
                <p className="text-white/60 text-sm">No recent stock movements logged.</p>
              ) : (
                movements.slice(0, 2).map((move, idx) => (
                  <div key={idx} className="flex items-center animate-in fade-in duration-200">
                    {/* VerticalBorder */}
                    <div className="w-[3px] h-[32px] bg-[#D8E2FF]/30 rounded-full shrink-0 mr-3"></div>
                    {/* Icon */}
                    <div className="w-[21px] h-[17px] flex items-center justify-center shrink-0 mr-4">
                      {getMovementIcon(move.type)}
                    </div>
                    {/* Text Container */}
                    <div className="flex flex-col min-w-0">
                      <p className="font-semibold text-[14px] leading-[20px] text-white truncate">
                        {move.type}: {move.name}
                      </p>
                      <p className="text-[12px] font-normal leading-[18px] text-white/60 mt-0.5">
                        {move.source} → {move.destination}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Batch & Expiry Ledger */}
      <div className="bg-white p-6 rounded-[12px] border-[1px] border-[#C5C5D4] shadow-[0px_1px_2px_0px_rgba(0,0,0,0.05)] shrink-0 flex flex-col gap-6">
        <div className="flex items-center justify-between">
          <h3 className="font-semibold text-[20px] leading-[28px] text-[#0B1C30]">Batch & Expiry Ledger</h3>
          <div className="flex gap-2">
            <button 
              onClick={handleExportPDF}
              className="h-[34px] flex items-center justify-center px-4 rounded-[8px] bg-[#EFF4FF] border-[1px] border-[#C5C5D4] text-[12px] font-medium leading-[16px] text-[#0B1C30] shadow-sm hover:bg-[#E1ECFF] active:scale-95 transition-all cursor-pointer"
            >
              Export PDF
            </button>
            {showDateInput ? (
              <div className="relative flex items-center h-[34px]">
                <input 
                  type="text" 
                  placeholder="DD/MM/YYYY (e.g. 12/10/2025)"
                  value={selectedDate}
                  onChange={handleDateInputChange}
                  maxLength={10}
                  autoFocus
                  className="h-full px-3 pr-8 bg-[#EFF4FF] border-[1px] border-[#C5C5D4] rounded-[8px] text-[12px] font-medium text-[#0B1C30] outline-none w-[220px] shadow-sm placeholder-[#454652]/50"
                />
                <button 
                  onClick={() => {
                    setShowDateInput(false);
                    setSelectedDate('');
                  }}
                  className="absolute right-2.5 text-[#454652] hover:text-[#0B1C30] cursor-pointer font-bold text-[14px]"
                  title="Close and Clear"
                >
                  ×
                </button>
              </div>
            ) : (
              <button 
                onClick={() => setShowDateInput(true)}
                className="h-[34px] flex items-center justify-center px-4 rounded-[8px] bg-[#EFF4FF] border-[1px] border-[#C5C5D4] text-[12px] font-medium leading-[16px] text-[#0B1C30] shadow-sm hover:bg-[#E1ECFF] active:scale-95 transition-all cursor-pointer"
              >
                Filter by Date
              </button>
            )}
          </div>
        </div>

        {/* Ledger Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {isLoading ? (
            <div className="flex items-center justify-center p-8 bg-[#F8F9FF] border-[1px] border-[#C5C5D4] rounded-[8px] text-center w-full col-span-4 min-h-[162px]">
              <p className="text-[14px] font-medium text-[#454652]">Loading ledger batches...</p>
            </div>
          ) : filteredBatches.length === 0 ? (
            <div className="flex flex-col items-center justify-center p-8 bg-[#F8F9FF] border-[1px] border-dashed border-[#C5C5D4] rounded-[8px] text-center w-full col-span-4 min-h-[162px]">
              <p className="text-[14px] font-medium text-[#454652] mb-2">No batches found expiring on this date.</p>
              <button 
                onClick={() => setSelectedDate('')}
                className="text-[12px] font-semibold text-[#061E8A] hover:underline cursor-pointer bg-transparent border-none p-0"
              >
                Reset Date Filter
              </button>
            </div>
          ) : (
            filteredBatches.map((batch, index) => (
              <div key={index} className="flex flex-col justify-between h-[162px] p-4 bg-[#F8F9FF] border-[1px] border-[#C5C5D4] rounded-[8px] hover:shadow-md transition-all text-left">
                <div className="flex items-center justify-between">
                  <div className="h-[34px] w-[34px] rounded-[8px] bg-[#061E8A]/10 flex items-center justify-center text-[#061E8A] shrink-0">
                    <QrCode size={18} className="w-[18px] h-[18px]" />
                  </div>
                  <span className="text-[10px] font-bold leading-[15px] text-[#0B1C30]">{batch.lot}</span>
                </div>

                <div className="flex flex-col min-w-0">
                  <h4 className="font-normal text-[16px] leading-[24px] text-[#0B1C30] truncate">{batch.name}</h4>
                  <p className="text-[12px] font-medium leading-[16px] text-[#454652] mt-1">Expiry: {batch.expiry}</p>
                </div>

                <div className="flex items-center justify-between">
                  <span className="text-[12px] font-medium leading-[16px] text-[#454652]">Qty: {batch.qty}</span>
                  <span className={`text-[12px] font-bold leading-[18px] ${getLedgerStatusColor(batch.status)}`}>
                    {batch.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Requisition Modal Overlay */}
      {showModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white border border-gray-200 rounded-[16px] shadow-2xl w-full max-w-[500px] overflow-hidden relative animate-in fade-in zoom-in-95 duration-200 text-left">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center bg-[#F8FAFC]">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <Plus size={20} />
                <h3 className="text-[16px] font-bold text-[#0F172A]">Raise New Requisition</h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-gray-100 transition text-[#64748B] bg-transparent border-none cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Modal Body / Form */}
            <form onSubmit={handleRaiseRequisition} className="p-6 space-y-4">
              {formError && (
                <div className="p-3 bg-[#FFDAD6]/30 border border-[#BA1A1A]/20 rounded-[8px] text-[#BA1A1A] text-[13px] font-medium flex items-center gap-2">
                  <AlertTriangle size={16} />
                  <span>{formError}</span>
                </div>
              )}

              {/* Item Name */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Item Name *
                </label>
                <input
                  type="text"
                  placeholder="e.g. Adrenaline 1mg Injection"
                  value={newItemName}
                  onChange={(e) => setNewItemName(e.target.value)}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                  required
                />
              </div>

              {/* Quantity & Unit */}
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                    Quantity *
                  </label>
                  <input
                    type="number"
                    min="1"
                    placeholder="e.g. 50"
                    value={newQuantity}
                    onChange={(e) => setNewQuantity(e.target.value)}
                    className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A]"
                    required
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                    Unit
                  </label>
                  <select
                    value={newUnit}
                    onChange={(e) => setNewUnit(e.target.value)}
                    className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer"
                  >
                    <option value="Units">Units</option>
                    <option value="Bags">Bags</option>
                    <option value="Vials">Vials</option>
                    <option value="Boxes">Boxes</option>
                    <option value="Ampoules">Ampoules</option>
                    <option value="Tubes">Tubes</option>
                  </select>
                </div>
              </div>

              {/* Department */}
              <div className="space-y-1.5">
                <label className="text-[12px] font-semibold tracking-wider text-[#64748B] uppercase block">
                  Requesting Department
                </label>
                <select
                  value={newDepartment}
                  onChange={(e) => setNewDepartment(e.target.value)}
                  className="w-full h-11 px-4 border border-[#E2E8F0] rounded-lg text-sm bg-white outline-none focus:ring-2 focus:ring-[#061E8A]/10 focus:border-[#061E8A] transition-all text-[#0F172A] cursor-pointer"
                >
                  <option value="ER / Trauma">ER / Trauma</option>
                  <option value="General Ward">General Ward</option>
                  <option value="Urology">Urology</option>
                  <option value="ICU">ICU</option>
                  <option value="Pediatrics">Pediatrics</option>
                  <option value="Surgical Unit">Surgical Unit</option>
                  <option value="OPD">OPD</option>
                  <option value="Central Pharmacy">Central Pharmacy</option>
                </select>
              </div>

              {/* Modal Actions */}
              <div className="pt-4 border-t border-gray-100 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-5 py-2.5 bg-white border border-[#CBD5E1] rounded-lg text-sm font-bold text-[#334155] hover:bg-slate-50 transition cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-[#001261] hover:opacity-90 rounded-lg text-sm font-bold text-white transition shadow-md cursor-pointer"
                >
                  Submit Requisition
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Inventory;
