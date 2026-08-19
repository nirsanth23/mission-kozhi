import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Package, Plus, DollarSign, Clock, User, Clipboard, CheckCircle, CheckCircle2, AlertTriangle, FileText, ShieldAlert, ShoppingCart, Trash2 } from 'lucide-react';
import { getServices, getMyServiceCharges, createServiceCharge, createBatchServiceCharges, getScopedPatients, getPatientServiceHistory } from '../api/nurseServiceChargesApi';
import { updateDressingRequestStatus } from '../api/nurseDressingRequestApi';
import { useNurseProfile } from '../context/NurseProfileContext';
import NurseLayout from '../component/layout/NurseLayout';
import NurseDutyBlock from "../components/NurseDutyBlock";
import toast from 'react-hot-toast';
import NurseConfirmModal from '../component/common/NurseConfirmModal';
import Pagination, { paginateData, usePagination } from "../../../utils/pagination";

export default function NurseServiceCharges() {
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);
  const initialPatientId = query.get("patientId") || "";
  const dressingRequestId = query.get("dressingRequestId") || null;

  const {  profile, assignmentType , nurseContext } = useNurseProfile();
  const role = assignmentType?.toUpperCase() || 'STAFF_NURSE';

  // Determine allowed tabs based on role
  const canSeeInpatient = ['STAFF_NURSE', 'WARD_INCHARGE_NURSE', 'ICU_NURSE'].includes(role);
  const canSeeOutpatient = ['OUTPATIENT_NURSE', 'DRESSING_NURSE'].includes(role);
  const canSeeOT = role === 'OT_NURSE';

  // Default to Outpatient if they can't see Inpatient but can see Outpatient
  const defaultTab = (!canSeeInpatient && canSeeOutpatient) || !!dressingRequestId ? 1 : 0;

  const [activeTab, setActiveTab] = useState(defaultTab);
  const [patients, setPatients] = useState([]);
  const [services, setServices] = useState([]);
  const [recentCharges, setRecentCharges] = useState([]);
  const [patientHistory, setPatientHistory] = useState([]);
  const [loading, setLoading] = useState(false);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');
  const [confirmCartModal, setConfirmCartModal] = useState(false);

  const { currentPage: recentChargesPage, itemsPerPage: recentChargesItemsPerPage, setCurrentPage: setRecentChargesPage, setItemsPerPage: setRecentChargesItemsPerPage } = usePagination(recentCharges, 5);
  const { currentPage: historyPage, itemsPerPage: historyItemsPerPage, setCurrentPage: setHistoryPage, setItemsPerPage: setHistoryItemsPerPage } = usePagination(patientHistory, 4);

  // Sync active tab when role loads
  useEffect(() => {
    if ((!canSeeInpatient && canSeeOutpatient) || !!dressingRequestId) {
      setActiveTab(1);
    }
  }, [role, canSeeInpatient, canSeeOutpatient, dressingRequestId]);

  const [formData, setFormData] = useState({
    patientId: initialPatientId,
    serviceId: '',
    quantity: 1,
    notes: ''
  });

  const [cart, setCart] = useState([]);

  const patientType = (['DRESSING_NURSE', 'OUTPATIENT_NURSE', 'OUTPATIENT_ASSISTANT_NURSE'].includes(role) || !!dressingRequestId)
    ? 'OUTPATIENT'
    : (activeTab === 0 ? 'INPATIENT' : (activeTab === 1 ? 'OUTPATIENT' : 'OT'));

  useEffect(() => {
    fetchInitialData();
  }, [activeTab]);

  const fetchInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      const allPts = await getScopedPatients();
      setPatients(allPts || []);

      const svcs = await getServices(patientType);
      setServices(svcs || []);

      const charges = await getMyServiceCharges();
      setRecentCharges(charges || []);

      setFormData(prev => ({
        ...prev,
        serviceId: '',
        quantity: 1,
        notes: ''
      }));
      setPatientHistory([]);

      if (initialPatientId) {
        fetchPatientHistory(initialPatientId);
      }
    } catch (err) {
      console.error(err);
      setError('Failed to load required clinical data.');
    } finally {
      setLoading(false);
    }
  };

  const fetchPatientHistory = async (patientId) => {
    if (!patientId) {
      setPatientHistory([]);
      return;
    }
    setHistoryLoading(true);
    try {
      const hist = await getPatientServiceHistory(patientId);
      setPatientHistory(hist || []);
    } catch (err) {
      console.error('Failed to fetch patient history', err);
      setPatientHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData({
      ...formData,
      [name]: value
    });

    if (name === 'patientId') {
      fetchPatientHistory(value);
    }
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    if (!formData.patientId || !formData.serviceId || formData.quantity < 1) {
      setError('Please select a patient, service item, and valid quantity.');
      return;
    }
    const selSvc = services.find(s => s.id.toString() === formData.serviceId);
    if (!selSvc) return;

    setCart([...cart, {
      ...formData,
      id: Date.now(),
      serviceName: selSvc.itemName,
      unitPrice: selSvc.charge,
      total: selSvc.charge * formData.quantity
    }]);

    setFormData({ ...formData, serviceId: '', quantity: 1, notes: '' });
    setError(null);
  };

  const handleRemoveFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const handleSubmitCart = async () => {
    if (cart.length === 0) return;
    setConfirmCartModal(false);
    setSubmitting(true);
    setError(null);
    setSuccess('');
    try {
      const payload = cart.map(item => ({
        patientId: item.patientId,
        patientType: patientType,
        serviceId: String(item.serviceId),
        quantity: item.quantity,
        notes: item.notes || ''
      }));

      await createBatchServiceCharges(payload);
      
      toast.success('All service charges have been submitted and sent to Receptionist Billing.');
      window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));

      setCart([]);
      fetchInitialData();
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit service charges');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedService = services.find(s => s.id.toString() === formData.serviceId);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 font-sans">

        {/* ================= PAGE HEADER ================= */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight flex items-center gap-3">
              <Package className="w-7 h-7 text-[#061E8A]" />
              Nursing Service Charges
            </h1>
            <p className="text-sm text-slate-500 font-medium mt-1">
              Record procedural, nursing care, and dressing charges for patient billing.
            </p>
          </div>

        </div>

        {/* ================= NOTIFICATIONS ================= */}
        {error && (
          <div className="p-4 bg-rose-50 border border-rose-200 text-rose-700 rounded-2xl flex items-center gap-3 text-sm font-semibold shadow-sm animate-in fade-in">
            <AlertTriangle size={20} className="text-rose-500 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {success && (
          <div className="p-4 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-2xl flex items-center gap-3 text-sm font-semibold shadow-sm animate-in fade-in">
            <CheckCircle2 size={20} className="text-emerald-600 shrink-0" />
            <span>{success}</span>
          </div>
        )}

        {role === 'HEAD_NURSE' ? (
          <div className="bg-white rounded-2xl shadow-sm border border-slate-200 p-8 text-center max-w-lg mx-auto">
            <div className="w-14 h-14 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto mb-3">
              <ShieldAlert size={28} />
            </div>
            <h2 className="text-base font-bold text-slate-800 mb-1">Access Restricted</h2>
            <p className="text-sm text-slate-500">
              Head Nurse role is configured for ward administration and oversight. Service charge logging is reserved for floor and dressing staff.
            </p>
          </div>
        ) : (
          <>
            {/* ================= SERVICE CATEGORY TABS ================= */}
            <div className="flex items-center gap-2 bg-slate-200/70 p-1.5 rounded-2xl max-w-md">
              {canSeeInpatient && (
                <button
                  className={`flex-1 py-2.5 px-5 text-sm font-bold rounded-xl transition-all ${activeTab === 0
                    ? 'bg-white text-[#061E8A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                  onClick={() => setActiveTab(0)}
                >
                  Inpatient
                </button>
              )}
              {canSeeOutpatient && (
                <button
                  className={`flex-1 py-2.5 px-5 text-sm font-bold rounded-xl transition-all ${activeTab === 1
                    ? 'bg-white text-[#061E8A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                  onClick={() => setActiveTab(1)}
                >
                  Outpatient
                </button>
              )}
              {canSeeOT && (
                <button
                  className={`flex-1 py-2.5 px-5 text-sm font-bold rounded-xl transition-all ${activeTab === 2
                    ? 'bg-white text-[#061E8A] shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                    }`}
                  onClick={() => setActiveTab(2)}
                >
                  OT Unit
                </button>
              )}
            </div>

            {/* ================= MAIN ENTRY FORM CARD ================= */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div>
                  <h2 className="text-base font-bold text-slate-800">
                    Record New {patientType === 'INPATIENT' ? 'Inpatient Care' : (patientType === 'OUTPATIENT' ? 'Outpatient Procedure' : 'OT Procedure')} Charge
                  </h2>
                  <p className="text-xs font-medium text-slate-500 mt-0.5">
                    Select the patient and assign approved clinical services to their running invoice.
                  </p>
                </div>
                <span className="text-xs font-bold uppercase tracking-wider text-[#061E8A] bg-[#EAF6FF] px-3 py-1 rounded-full">
                  {patientType} Mode
                </span>
              </div>

              <div className="p-6">
                {loading ? (
                  <div className="flex justify-center p-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#061E8A]"></div>
                  </div>
                ) : (
                  <form onSubmit={handleAddToCart} className="space-y-6">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-5">

                      {/* Patient Select */}
                      <div className="md:col-span-6">
                        <label className="block text-[13px] font-bold text-slate-700 mb-2">
                          Target Patient <span className="text-rose-500">*</span>
                        </label>
                        {initialPatientId ? (
                          <div className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl px-4 flex items-center text-slate-700 text-sm font-semibold">
                            <User className="w-5 h-5 text-[#061E8A] mr-2.5" />
                            <span>
                              {patients.find(p => p.patientId === formData.patientId)?.patientName || "Patient"} ({formData.patientId})
                            </span>
                            <span className="ml-auto text-xs font-bold bg-[#EAF6FF] text-[#061E8A] px-2.5 py-0.5 rounded-full">Locked</span>
                          </div>
                        ) : (
                          <>
                            <select
                              name="patientId"
                              value={formData.patientId}
                              onChange={handleChange}
                              disabled={submitting}
                              className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 px-4 focus:bg-white focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A] outline-none transition-all"
                              required
                            >
                              <option value="">-- Choose Assigned Patient --</option>
                              {patients.map(p => (
                                <option key={p.patientId} value={p.patientId}>
                                  {p.patientName || p.name} ({p.patientId}) {p.ward ? `• ${p.ward}` : ''}
                                </option>
                              ))}
                            </select>
                            {patients.length === 0 && (
                              <p className="text-xs font-semibold text-rose-500 mt-1.5">
                                {role === 'OT_NURSE'
                                  ? "OT patient registry module has no assigned active patients currently."
                                  : "No admitted patients in your assigned ward."}
                              </p>
                            )}
                          </>
                        )}
                      </div>

                      {/* Service Select */}
                      <div className="md:col-span-6">
                        <label className="block text-[13px] font-bold text-slate-700 mb-2">
                          Service Item <span className="text-rose-500">*</span>
                        </label>
                        <select
                          name="serviceId"
                          value={formData.serviceId}
                          onChange={handleChange}
                          disabled={submitting}
                          className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 px-4 focus:bg-white focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A] outline-none transition-all"
                          required
                        >
                          <option value="">-- Select Admin Master Pricing Item --</option>
                          {services.map(s => (
                            <option key={s.id} value={s.id}>
                              {s.itemName} — ${Number(s.charge || 0).toFixed(2)}
                            </option>
                          ))}
                        </select>
                        {services.length === 0 && <p className="text-xs font-semibold text-rose-500 mt-1.5">No active services configured in master tariff</p>}
                      </div>

                      {/* Unit Price */}
                      <div className="md:col-span-3">
                        <label className="block text-[13px] font-bold text-slate-700 mb-2">
                          Unit Price
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400">
                            <DollarSign size={16} />
                          </div>
                          <input
                            type="text"
                            value={selectedService ? selectedService.charge.toFixed(2) : '0.00'}
                            readOnly
                            className="w-full h-12 border border-slate-200 bg-slate-100/70 text-slate-700 font-bold text-sm rounded-xl pl-9 pr-4 outline-none cursor-not-allowed"
                          />
                        </div>
                      </div>

                      {/* Quantity */}
                      <div className="md:col-span-3">
                        <label className="block text-[13px] font-bold text-slate-700 mb-2">
                          Quantity <span className="text-rose-500">*</span>
                        </label>
                        <input
                          type="number"
                          name="quantity"
                          value={formData.quantity}
                          onChange={handleChange}
                          min="1"
                          disabled={submitting}
                          required
                          className="w-full h-12 rounded-xl border border-slate-200 bg-slate-50 text-sm font-bold text-slate-800 px-4 focus:bg-white focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A] outline-none transition-all"
                        />
                      </div>

                      {/* Total Amount */}
                      <div className="md:col-span-6">
                        <label className="block text-[13px] font-bold text-slate-700 mb-2">
                          Item Total
                        </label>
                        <div className="relative">
                          <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-[#061E8A]">
                            <DollarSign size={18} />
                          </div>
                          <input
                            type="text"
                            value={selectedService ? (selectedService.charge * formData.quantity).toFixed(2) : '0.00'}
                            readOnly
                            className="w-full h-12 border border-slate-200 bg-[#EAF6FF]/50 text-[#061E8A] font-black text-base rounded-xl pl-10 pr-4 outline-none cursor-not-allowed"
                          />
                        </div>
                      </div>

                      {/* Notes / Clinical Justification */}
                      <div className="md:col-span-12">
                        <label className="block text-[13px] font-bold text-slate-700 mb-2">
                          Clinical Notes / Justification (Optional)
                        </label>
                        <textarea
                          name="notes"
                          value={formData.notes}
                          onChange={handleChange}
                          rows="2"
                          disabled={submitting}
                          placeholder="Add any specific clinical notes, dressing details, or ward reference..."
                          className="w-full rounded-xl border border-slate-200 bg-slate-50 text-sm font-medium text-slate-800 px-4 py-3 focus:bg-white focus:border-[#061E8A] focus:ring-1 focus:ring-[#061E8A] outline-none transition-all resize-none"
                        ></textarea>
                      </div>
                    </div>

                    <div className="flex justify-end pt-4 border-t border-slate-100">
                      <button
                        type="submit"
                        disabled={submitting || !formData.patientId || !formData.serviceId}
                        className="bg-[#061E8A] hover:bg-[#04155f] text-white font-bold text-sm py-3 px-6 rounded-xl flex items-center gap-2 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <Plus size={18} />
                        Add to Batch Queue
                      </button>
                    </div>
                  </form>
                )}

                {/* ================= BATCH CART ================= */}
                {cart.length > 0 && (
                  <div className="mt-8 pt-6 border-t border-slate-200">
                    <div className="flex items-center justify-between mb-3">
                      <h3 className="text-sm font-bold uppercase tracking-wider text-slate-700 flex items-center gap-2">
                        <ShoppingCart size={18} className="text-[#061E8A]" />
                        Ready to Post to Patient Bill ({cart.length})
                      </h3>
                    </div>

                    <div className="rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
                      <table className="w-full text-left">
                        <thead className="bg-slate-50 border-b border-slate-200">
                          <tr>
                            <th className="p-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">Service</th>
                            <th className="p-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-center">Qty</th>
                            <th className="p-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-right">Subtotal</th>
                            <th className="p-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 bg-white">
                          {cart.map(item => (
                            <tr key={item.id} className="hover:bg-slate-50/50 transition-colors">
                              <td className="p-3.5">
                                <p className="text-sm font-bold text-slate-800">{item.serviceName}</p>
                                {item.notes && <p className="text-xs text-slate-400 truncate max-w-xs mt-0.5">{item.notes}</p>}
                              </td>
                              <td className="p-3.5 text-center text-sm font-bold text-slate-700">{item.quantity}</td>
                              <td className="p-3.5 text-right text-sm font-black text-slate-800">${item.total.toFixed(2)}</td>
                              <td className="p-3.5 text-center">
                                <button
                                  onClick={() => handleRemoveFromCart(item.id)}
                                  className="text-rose-500 hover:text-rose-700 p-1.5 rounded-lg hover:bg-rose-50 transition-colors"
                                  title="Remove item"
                                >
                                  <Trash2 size={16} />
                                </button>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                        <tfoot className="bg-slate-50 border-t border-slate-200">
                          <tr>
                            <td colSpan="2" className="p-3.5 text-right text-sm font-bold text-slate-600">Batch Total:</td>
                            <td className="p-3.5 text-right text-base font-black text-[#061E8A]">
                              ${cart.reduce((sum, item) => sum + item.total, 0).toFixed(2)}
                            </td>
                            <td></td>
                          </tr>
                        </tfoot>
                      </table>
                    </div>

                    <div className="flex justify-end mt-4">
                      <button
                        onClick={() => setConfirmCartModal(true)}
                        disabled={submitting}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm py-3 px-7 rounded-xl flex items-center gap-2 transition-all shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        <CheckCircle2 size={18} />
                        {submitting ? 'Posting Charges...' : 'Confirm & Commit Charges'}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* ================= RECENT CHARGES TABLE ================= */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
              <div className="px-6 py-4 border-b border-slate-100 bg-slate-50/50 flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <Clipboard size={18} className="text-[#061E8A]" />
                  <h2 className="text-base font-bold text-slate-800">
                    My Recent Service Charges
                  </h2>
                </div>
                <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                  {recentCharges.length} Entries
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50/80 border-b border-slate-200">
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">Date & Time</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">Patient</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">Type</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500">Service</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-center">Qty</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-right">Unit Price</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-right">Total</th>
                      <th className="px-5 py-3.5 text-xs font-bold uppercase tracking-wider text-slate-500 text-center">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 bg-white">
                    {recentCharges.length === 0 ? (
                      <tr>
                        <td colSpan="8" className="p-8 text-center text-sm font-semibold text-slate-400">
                          No service charges recorded yet.
                        </td>
                      </tr>
                    ) : (
                      paginateData(recentCharges, recentChargesPage, recentChargesItemsPerPage).map((charge) => (
                        <tr key={charge.id} className="hover:bg-slate-50/50 transition-colors">
                          <td className="px-5 py-4 text-sm text-slate-600 font-medium">
                            <div className="flex items-center gap-1.5">
                              <Clock size={15} className="text-slate-400" />
                              {charge.createdAt ? new Date(charge.createdAt).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' }) : '-'}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <div className="text-sm font-bold text-slate-800">{charge.patientName}</div>
                            <div className="text-xs text-slate-400 font-medium mt-0.5 flex items-center gap-1">
                              <User size={13} />
                              {charge.patientId}
                            </div>
                          </td>
                          <td className="px-5 py-4">
                            <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${charge.patientType === 'INPATIENT'
                              ? 'bg-indigo-50 text-indigo-700 border border-indigo-200'
                              : 'bg-purple-50 text-purple-700 border border-purple-200'
                              }`}>
                              {charge.patientType}
                            </span>
                          </td>
                          <td className="px-5 py-4 text-sm text-slate-800 font-semibold">{charge.serviceType}</td>
                          <td className="px-5 py-4 text-center text-sm font-bold text-slate-700">{charge.quantity}</td>
                          <td className="px-5 py-4 text-right text-sm text-slate-600 font-medium">${(charge.unitPrice || 0).toFixed(2)}</td>
                          <td className="px-5 py-4 text-right text-sm font-black text-[#061E8A]">${(charge.totalPrice || 0).toFixed(2)}</td>
                          <td className="px-5 py-4 text-center">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${charge.status === 'Completed' || charge.status === 'ADDED_TO_BILL'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                              {charge.status || 'PENDING'}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
              {recentCharges.length > 0 && (
                <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
                  <Pagination
                    currentPage={recentChargesPage}
                    totalItems={recentCharges.length}
                    itemsPerPage={recentChargesItemsPerPage}
                    onPageChange={setRecentChargesPage}
                    onPageSizeChange={setRecentChargesItemsPerPage}
                  />
                </div>
              )}
            </div>

            {/* ================= SCOPED PATIENT HISTORY ================= */}
            {formData.patientId && (
              <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
                <div className="px-6 py-4 border-b border-slate-100 bg-[#EAF6FF]/30 flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <FileText size={18} className="text-[#061E8A]" />
                    <h2 className="text-base font-bold text-slate-800">
                      Patient Care History — {formData.patientId}
                    </h2>
                  </div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#061E8A] bg-white px-3 py-1 rounded-full border border-blue-100">
                    Scoped Ledger
                  </span>
                </div>

                <div className="p-6">
                  {historyLoading ? (
                    <div className="flex justify-center p-6">
                      <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-[#061E8A]"></div>
                    </div>
                  ) : patientHistory.length === 0 ? (
                    <p className="text-sm text-slate-400 font-semibold italic text-center py-4">No past service charges found for this patient in your scope.</p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {paginateData(patientHistory, historyPage, historyItemsPerPage).map((hist) => (
                          <div key={hist.id} className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 hover:bg-white hover:border-[#061E8A]/30 transition-all flex justify-between items-center shadow-xs">
                          <div>
                            <h4 className="text-sm font-bold text-slate-800">{hist.serviceType}</h4>
                            <p className="text-xs text-slate-500 font-medium mt-0.5">
                              Recorded by: <span className="font-semibold text-slate-700">{hist.nurseName || hist.nurseId}</span> • {hist.createdAt ? new Date(hist.createdAt).toLocaleDateString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : '-'}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-bold ${hist.status === 'Completed' || hist.status === 'ADDED_TO_BILL'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                              }`}>
                              {hist.status || 'PENDING'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                    {patientHistory.length > 0 && (
                      <div className="mt-4 border-t border-slate-100 pt-4">
                        <Pagination
                          currentPage={historyPage}
                          totalItems={patientHistory.length}
                          itemsPerPage={historyItemsPerPage}
                          onPageChange={setHistoryPage}
                          onPageSizeChange={setHistoryItemsPerPage}
                        />
                      </div>
                    )}
                    </>
                  )}
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Cart submit confirmation modal */}
      <NurseConfirmModal
        open={confirmCartModal}
        title="Post Service Charges?"
        message={`You are about to post ${cart.length} service charge${cart.length !== 1 ? 's' : ''} totalling $${cart.reduce((s, i) => s + i.total, 0).toFixed(2)} to the patient billing system. This action cannot be undone.`}
        confirmText="Post Charges"
        cancelText="Review Cart"
        iconType="question"
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
        onConfirm={handleSubmitCart}
        onCancel={() => setConfirmCartModal(false)}
      />
    </NurseLayout>
  );
}
