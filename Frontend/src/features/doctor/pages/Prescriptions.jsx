import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { 
  Plus, 
  Search, 
  FileText, 
  Eye, 
  Download, 
  Pill, 
  Clock, 
  CheckCircle2, 
  AlertTriangle,
  ChevronDown
} from 'lucide-react';
import Swal from '../utils/DoctorSwal';
import { getDoctorPrescriptions } from '../api/prescriptionsApi';

const Prescriptions = () => {
  const navigate = useNavigate();
  const [prescriptions, setPrescriptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  
  // Search & Filter State
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ALL');

  useEffect(() => {
    const fetchPrescriptions = async () => {
      try {
        setLoading(true);
        setError('');
        const data = await getDoctorPrescriptions();
        setPrescriptions(data);
      } catch (err) {
        console.error('Failed to fetch doctor prescriptions:', err);
        setError('Failed to load prescriptions list from the database.');
      } finally {
        setLoading(false);
      }
    };
    fetchPrescriptions();
  }, []);

  // Compute operational statistics
  const stats = useMemo(() => {
    let total = prescriptions.length;
    let pending = 0;
    let dispensed = 0;
    let cancelled = 0;
    let highPriority = 0;

    prescriptions.forEach(p => {
      const statusUpper = (p.status || '').toUpperCase();
      if (statusUpper.includes('CANCEL')) {
        cancelled++;
      } else if (statusUpper === 'SENT_TO_PHARMACY' || statusUpper === 'SENT') {
        pending++;
      } else if (statusUpper === 'DISPENSED') {
        dispensed++;
      }

      if (p.priority === 'URGENT' || p.priority === 'CRITICAL' || p.priority === 'EMERGENCY') {
        highPriority++;
      }
    });

    return { total, pending, dispensed, cancelled, highPriority };
  }, [prescriptions]);

  // Filtered prescriptions list
  const filteredPrescriptions = useMemo(() => {
    return prescriptions.filter(p => {
      // 1. Search Query (matches patient code, patient name, or medicine name)
      const q = searchQuery.toLowerCase().trim();
      const matchQuery = !q || 
        (p.patientCode && p.patientCode.toLowerCase().includes(q)) ||
        (p.patientName && p.patientName.toLowerCase().includes(q)) ||
        (p.id && String(p.id).includes(q)) ||
        (p.items && p.items.some(item => item.medicineName && item.medicineName.toLowerCase().includes(q)));

      // 2. Priority Filter
      const matchPriority = priorityFilter === 'ALL' || 
        (p.priority && p.priority.toUpperCase() === priorityFilter);

      // 3. Status Filter
      const statusUpper = (p.status || '').toUpperCase();
      const matchStatus = statusFilter === 'ALL' || 
        (statusFilter === 'PENDING' && (statusUpper === 'SENT_TO_PHARMACY' || statusUpper === 'SENT')) ||
        (statusFilter === 'DISPENSED' && statusUpper === 'DISPENSED') ||
        (statusFilter === 'CANCELLED' && statusUpper.includes('CANCEL'));

      return matchQuery && matchPriority && matchStatus;
    });
  }, [prescriptions, searchQuery, priorityFilter, statusFilter]);

  // Format date helper
  const formatDate = (dateStr) => {
    if (!dateStr) return 'N/A';
    const d = new Date(dateStr);
    if (isNaN(d.getTime())) return dateStr;
    return d.toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }) + ' ' + d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  };

  // Detailed view of items inside a prescription in a popup modal
  const handleViewDetails = (prescription) => {
    const statusUpper = (prescription.status || '').toUpperCase();
    const isCancelled = statusUpper.includes('CANCEL');
    const isDispensed = statusUpper === 'DISPENSED';
    const statusText = isCancelled ? 'Cancelled' : isDispensed ? 'Dispensed' : 'Sent to Pharmacy';
    const statusColor = isCancelled ? '#DC2626' : isDispensed ? '#16A34A' : '#D97706';

    const itemsHtml = `
      <div style="text-align: left; max-height: 400px; overflow-y: auto;" class="scrollbar-thin">
        <div style="margin-bottom: 12px; font-size: 13.5px; color: #4A5568;">
          <p><strong>Patient ID:</strong> ${prescription.patientCode || 'N/A'}</p>
          <p><strong>Patient Name:</strong> ${prescription.patientName || 'N/A'}</p>
          <p><strong>Priority:</strong> <span class="font-bold">${prescription.priority}</span></p>
          <p><strong>Status:</strong> <span class="font-bold" style="color: ${statusColor};">${statusText}</span></p>
          ${prescription.notes ? `<p><strong>Notes:</strong> ${prescription.notes}</p>` : ''}
        </div>
        <table style="width: 100%; border-collapse: collapse; font-size: 12.5px; border: 1px solid #E2E8F0;">
          <thead>
            <tr style="background-color: #061E8A; color: white;">
              <th style="padding: 10px 12px; border: 1px solid #E2E8F0;">Medicine</th>
              <th style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center;">Dosage (M-A-N)</th>
              <th style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center;">Meal</th>
              <th style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center;">Qty</th>
              <th style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center;">Duration</th>
            </tr>
          </thead>
          <tbody>
            ${prescription.items.map(item => `
              <tr style="background-color: #F8FAFC;">
                <td style="padding: 10px 12px; border: 1px solid #E2E8F0; font-weight: 600; color: #1A202C;">
                  ${item.medicineName}
                </td>
                <td style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center; color: #4A5568;">
                  ${item.morningDose || 0}-${item.afternoonDose || 0}-${item.nightDose || 0}
                </td>
                <td style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center; color: #4A5568;">
                  ${item.mealTime || 'After Meals'}
                </td>
                <td style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center; color: #4A5568; font-weight: bold;">
                  ${item.quantity}
                </td>
                <td style="padding: 10px 12px; border: 1px solid #E2E8F0; text-align: center; color: #4A5568;">
                  ${item.duration ? `${item.duration} Days` : '—'}
                </td>
              </tr>
              ${item.specialInstructions ? `
                <tr style="background-color: #FFFDF5;">
                  <td colspan="5" style="padding: 6px 12px; border: 1px solid #E2E8F0; font-size: 11px; color: #B7791F; italic;">
                    <strong>Instructions:</strong> ${item.specialInstructions}
                  </td>
                </tr>
              ` : ''}
            `).join('')}
          </tbody>
        </table>
      </div>
    `;

    Swal.fire({
      title: `Prescription #${prescription.id} Details`,
      html: itemsHtml,
      width: '650px',
      confirmButtonText: 'Close',
      confirmButtonColor: '#061E8A'
    });
  };

  const handleExportLog = () => {
    Swal.fire({
      title: 'Export Prescription Log',
      text: 'Preparing prescription data file for download...',
      icon: 'info',
      timer: 1500,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      }
    }).then(() => {
      Swal.fire('Export Successful', 'Prescription log exported in CSV format.', 'success');
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      
      {/* HEADER SECTION */}
      <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Prescriptions History</h1>
          <p className="text-[13px] text-gray-500 font-medium mt-1">
            Complete track record of patient medication prescriptions created by you.
          </p>
        </div>

      </div>

      {/* METRIC CARDS ROW */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {/* Total Prescriptions */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Total Issued
            </span>
            <span className="text-[24px] font-black text-[#061E8A] leading-none">
              {String(stats.total).padStart(2, '0')}
            </span>
          </div>
          <div className="w-10 h-10 bg-[#EAF6FF] text-[#061E8A] rounded-full flex items-center justify-center shrink-0">
            <Pill size={16} />
          </div>
        </div>

        {/* Pending Processing */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Sent to Pharmacy
            </span>
            <span className="text-[24px] font-black text-amber-600 leading-none">
              {String(stats.pending).padStart(2, '0')}
            </span>
          </div>
          <div className="w-10 h-10 bg-[#FFFBEB] text-amber-600 rounded-full flex items-center justify-center shrink-0 border border-amber-100">
            <Clock size={16} />
          </div>
        </div>

        {/* Dispensed */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Dispensed
            </span>
            <span className="text-[24px] font-black text-green-600 leading-none">
              {String(stats.dispensed).padStart(2, '0')}
            </span>
          </div>
          <div className="w-10 h-10 bg-[#F0FDF4] text-green-600 rounded-full flex items-center justify-center shrink-0 border border-green-100">
            <CheckCircle2 size={16} />
          </div>
        </div>

        {/* Cancelled */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              Cancelled
            </span>
            <span className="text-[24px] font-black text-red-600 leading-none">
              {String(stats.cancelled).padStart(2, '0')}
            </span>
          </div>
          <div className="w-10 h-10 bg-[#FEF2F2] text-red-600 rounded-full flex items-center justify-center shrink-0 border border-red-100">
            <AlertTriangle size={16} />
          </div>
        </div>

        {/* High Priority */}
        <div className="bg-white rounded-2xl p-4 border border-gray-200 shadow-sm flex items-center justify-between hover:shadow-md transition-shadow">
          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1">
              High Priority
            </span>
            <span className="text-[24px] font-black text-red-600 leading-none">
              {String(stats.highPriority).padStart(2, '0')}
            </span>
          </div>
          <div className="w-10 h-10 bg-[#FEF2F2] text-red-600 rounded-full flex items-center justify-center shrink-0 border border-red-100">
            <AlertTriangle size={16} />
          </div>
        </div>
      </div>

      {/* FILTER CONTROLS BAR */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
        
        {/* Search Input */}
        <div className="relative w-full md:max-w-xs">
          <input 
            type="text" 
            placeholder="Search ID, patient, or medicine..." 
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-[40px] rounded-xl bg-gray-50 border border-gray-200 pl-10 pr-4 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/20 focus:border-[#061E8A]/30 transition-all font-medium"
          />
          <Search size={14} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400" />
        </div>

        {/* Filters dropdown */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto justify-end">
          
          {/* Priority Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Priority:</span>
            <div className="relative">
              <select 
                value={priorityFilter} 
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="bg-gray-50 border border-gray-255 rounded-xl px-3 py-1.5 pr-8 text-[12px] font-bold text-gray-700 outline-none appearance-none cursor-pointer"
              >
                <option value="ALL">All Priorities</option>
                <option value="ROUTINE">Routine</option>
                <option value="CRITICAL">Critical</option>
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>

          {/* Status Filter */}
          <div className="flex items-center gap-1.5 shrink-0">
            <span className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Status:</span>
            <div className="relative">
              <select 
                value={statusFilter} 
                onChange={(e) => setStatusFilter(e.target.value)}
                className="bg-gray-50 border border-gray-255 rounded-xl px-3 py-1.5 pr-8 text-[12px] font-bold text-gray-700 outline-none appearance-none cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Sent to Pharmacy</option>
                <option value="DISPENSED">Dispensed</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
              <ChevronDown size={12} className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" />
            </div>
          </div>

        </div>
      </div>

      {/* TABLE CARD */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col p-6">
        <div className="flex items-center gap-2.5 mb-5">
          <FileText size={18} className="text-gray-700" />
          <h2 className="text-base font-bold text-gray-900 tracking-tight">Prescriptions Log</h2>
        </div>

        <div className="overflow-x-auto border border-gray-150 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6 font-semibold w-[12%]">Prescription ID</th>
                <th className="py-4 px-6 font-semibold w-[15%]">Patient ID</th>
                <th className="py-4 px-6 font-semibold w-[25%]">Patient Name</th>
                <th className="py-4 px-6 font-semibold w-[18%]">Issued Date & Time</th>
                <th className="py-4 px-6 font-semibold w-[10%] text-center">Priority</th>
                <th className="py-4 px-6 font-semibold w-[12%] text-center">Status</th>
                <th className="py-4 px-6 font-semibold w-[8%] text-center">Items</th>
                <th className="py-4 px-6 font-semibold w-[10%] text-center rounded-tr-xl">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-gray-400 italic">
                    Loading prescriptions history...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-red-500 italic">
                    {error}
                  </td>
                </tr>
              ) : filteredPrescriptions.length === 0 ? (
                <tr>
                  <td colSpan="8" className="text-center py-12 text-gray-400 italic">
                    No matching prescriptions found.
                  </td>
                </tr>
              ) : (
                filteredPrescriptions.map((p) => {
                  const statusUpper = (p.status || '').toUpperCase();
                  const isCancelled = statusUpper.includes('CANCEL');
                  const isDispensed = statusUpper === 'DISPENSED';
                  const isUrgent = p.priority === 'URGENT';
                  const isCritical = p.priority === 'CRITICAL' || p.priority === 'EMERGENCY';

                  let statusLabel = 'Sent to Pharmacy';
                  let statusStyles = 'bg-amber-50 text-amber-700 border border-amber-100';

                  if (isCancelled) {
                    statusLabel = 'Cancelled';
                    statusStyles = 'bg-red-50 text-red-700 border border-red-200';
                  } else if (isDispensed) {
                    statusLabel = 'Dispensed';
                    statusStyles = 'bg-green-50 text-green-700 border border-green-200';
                  }

                  return (
                    <tr 
                      key={p.id}
                      className="text-[13px] text-gray-600 hover:bg-gray-50/40 transition-colors"
                    >
                      {/* ID */}
                      <td className="py-4 px-6 font-bold text-gray-900 w-[12%]">#{p.id}</td>

                      {/* Patient ID */}
                      <td className="py-4 px-6 font-semibold text-gray-700 w-[15%]">{p.patientCode}</td>

                      {/* Patient Name */}
                      <td className="py-4 px-6 font-extrabold text-gray-950 text-[13.5px] w-[25%]">{p.patientName}</td>

                      {/* Date */}
                      <td className="py-4 px-6 text-gray-600 w-[18%]">{formatDate(p.sentToPharmacyAt)}</td>

                      {/* Priority */}
                      <td className="py-4 px-6 text-center w-[10%]">
                        <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md inline-block uppercase w-20 tracking-wider ${
                          isCritical 
                            ? 'bg-[#FEF2F2] text-red-700 border border-red-200' 
                            : isUrgent 
                              ? 'bg-[#FFFBEB] text-amber-700 border border-amber-200' 
                              : 'bg-slate-100 text-slate-600 border border-slate-200'
                        }`}>
                          {p.priority}
                        </span>
                      </td>

                      {/* Status */}
                      <td className="py-4 px-6 text-center w-[12%]">
                        <span className={`px-2 py-0.5 text-[10px] font-extrabold rounded-md inline-block uppercase w-28 tracking-wider ${statusStyles}`}>
                          {statusLabel}
                        </span>
                      </td>

                      {/* Items count */}
                      <td className="py-4 px-6 text-center font-bold text-gray-800 w-[8%]">
                        {p.items ? p.items.length : 0}
                      </td>

                      {/* Action */}
                      <td className="py-4 px-6 text-center w-[10%]">
                        <button 
                          onClick={() => handleViewDetails(p)}
                          className="flex items-center justify-center gap-1 mx-auto text-[#061E8A] hover:text-[#0a259c] hover:underline font-bold text-[12.5px] cursor-pointer outline-none bg-transparent border-none"
                        >
                          <Eye size={13.5} />
                          Details
                        </button>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

    </div>
  );
};

export default Prescriptions;
