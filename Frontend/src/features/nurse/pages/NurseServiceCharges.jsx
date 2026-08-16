import React, { useState, useEffect } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Package, Plus, DollarSign, Clock, User, Clipboard, CheckCircle, AlertTriangle, FileText } from 'lucide-react';
import { getServices, getMyServiceCharges, createServiceCharge, createBatchServiceCharges, getScopedPatients, getPatientServiceHistory } from '../api/nurseServiceChargesApi';
import { updateDressingRequestStatus } from '../api/nurseDressingRequestApi';
import { useNurseProfile } from '../context/NurseProfileContext';
import NurseLayout from '../component/layout/NurseLayout';
import Swal from 'sweetalert2';

export default function NurseServiceCharges() {
  const location = useLocation();
  const navigate = useNavigate();
  const query = new URLSearchParams(location.search);
  const initialPatientId = query.get("patientId") || "";
  const dressingRequestId = query.get("dressingRequestId") || null;

  const { profile, assignmentType } = useNurseProfile();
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
      // Filter by the currently active tab type
      const pts = allPts; // The backend already scopes patients strictly based on nurse role
      setPatients(pts || []);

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
      setError('Failed to load required data.');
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
      setError('Please fill all required fields correctly.');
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
  };

  const handleRemoveFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const handleSubmitCart = async () => {
    if (cart.length === 0) return;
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
      
      Swal.fire({
        icon: 'success',
        title: 'Charges Submitted',
        text: 'All service charges have been submitted and sent to Receptionist Billing.',
        timer: 2000,
        showConfirmButton: false
      });

      setSuccess('All service charges successfully recorded.');
      setCart([]);
      fetchInitialData();
    } catch (err) {
      console.error(err);
      setError('Failed to submit service charges.');
      Swal.fire('Error', 'Failed to submit service charges', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCompleteDressing = async () => {
    try {
      setSubmitting(true);
      await updateDressingRequestStatus(dressingRequestId, 'Completed');
      Swal.fire({
        icon: 'success',
        title: 'Dressing Completed',
        text: 'The dressing request has been successfully completed.',
        timer: 1500,
        showConfirmButton: false
      });
      setTimeout(() => {
        navigate('/nurse/dressing-requests');
      }, 1500);
    } catch (error) {
      Swal.fire('Error', 'Failed to complete dressing request', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedService = services.find(s => s.id.toString() === formData.serviceId);

  return (
    <NurseLayout>
      <div className="p-6 bg-gray-50 min-h-screen">
        <div className="flex items-center mb-6">
        <Package className="w-8 h-8 text-blue-600 mr-3" />
        <h1 className="text-2xl font-bold text-gray-800">Service Charges</h1>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-100 text-red-700 rounded-lg flex items-center shadow-sm">
          <AlertTriangle className="w-5 h-5 mr-2" />
          {error}
        </div>
      )}

      {success && (
        <div className="mb-4 p-4 bg-green-100 text-green-700 rounded-lg flex items-center shadow-sm">
          <CheckCircle className="w-5 h-5 mr-2" />
          {success}
        </div>
      )}

      {role === 'HEAD_NURSE' ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 p-8 text-center">
          <AlertTriangle className="w-12 h-12 text-yellow-500 mx-auto mb-4" />
          <h2 className="text-xl font-bold text-gray-800 mb-2">Access Restricted</h2>
          <p className="text-gray-600">HEAD_NURSE is not permitted to add service charges.</p>
        </div>
      ) : (
      <>
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8 overflow-hidden">
          <div className="flex border-b border-gray-200">
            {canSeeInpatient && (
              <button
                className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 0 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/30' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                onClick={() => setActiveTab(0)}
              >
                Inpatient Services
              </button>
            )}
            {canSeeOutpatient && (
              <button
                className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 1 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/30' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                onClick={() => setActiveTab(1)}
              >
                Outpatient Services
              </button>
            )}
            {canSeeOT && (
              <button
                className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 2 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/30' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
                onClick={() => setActiveTab(2)}
              >
                OT Services
              </button>
            )}
          </div>

          <div className="p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between mb-6 gap-4">
              <h2 className="text-lg font-semibold text-gray-800">
                Record New {patientType === 'INPATIENT' ? 'Inpatient' : (patientType === 'OUTPATIENT' ? 'Outpatient' : 'OT')} Service
              </h2>
              {dressingRequestId && (
                <button
                  onClick={handleCompleteDressing}
                  disabled={submitting}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-5 rounded-lg flex items-center transition-colors shadow-sm disabled:opacity-50"
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Complete Dressing Request
                </button>
              )}
            </div>

          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <form onSubmit={handleAddToCart} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Patient *</label>
                  {initialPatientId ? (
                    <div className="w-full bg-gray-50 border border-gray-200 rounded-lg px-4 py-2.5 flex items-center text-gray-700">
                      <User className="w-5 h-5 text-indigo-500 mr-2" />
                      <span className="font-medium">
                        {patients.find(p => p.patientId === formData.patientId)?.patientName || "Patient"} ({formData.patientId})
                      </span>
                      <span className="ml-auto text-xs font-semibold bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded">Locked</span>
                    </div>
                  ) : (
                    <>
                      <select
                        name="patientId"
                        value={formData.patientId}
                        onChange={handleChange}
                        disabled={submitting}
                        className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                        required
                      >
                        <option value="">-- Select Patient --</option>
                        {patients.map(p => (
                          <option key={p.patientId} value={p.patientId}>
                            {p.patientName || p.name} ({p.patientId}) {p.ward ? `- ${p.ward}` : ''}
                          </option>
                        ))}
                      </select>
                      {patients.length === 0 && (
                        <p className="text-xs text-red-500 mt-1">
                          {role === 'OT_NURSE'
                            ? "Missing Dependency: OT patient assignment module is not implemented yet. Cannot load scoped patients."
                            : "No allowed patients found"}
                        </p>
                      )}
                    </>
                  )}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Service *</label>
                  <select
                    name="serviceId"
                    value={formData.serviceId}
                    onChange={handleChange}
                    disabled={submitting}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                    required
                  >
                    <option value="">-- Select Admin Service --</option>
                    {services.map(s => (
                      <option key={s.id} value={s.id}>
                        {s.itemName}
                      </option>
                    ))}
                  </select>
                  {services.length === 0 && <p className="text-xs text-red-500 mt-1">No active services configured</p>}
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Unit Price ($)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <DollarSign className="h-4 w-4 text-gray-400" />
                    </div>
                    <input
                      type="text"
                      value={selectedService ? selectedService.charge.toFixed(2) : ''}
                      readOnly
                      className="w-full border border-gray-300 bg-gray-100 text-gray-600 rounded-lg pl-10 pr-4 py-2.5 outline-none cursor-not-allowed"
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">Fixed by administration</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Quantity *</label>
                  <input
                    type="number"
                    name="quantity"
                    value={formData.quantity}
                    onChange={handleChange}
                    min="1"
                    disabled={submitting}
                    required
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
                  />
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Total Amount ($)</label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
                      <DollarSign className="h-5 w-5 text-gray-700" />
                    </div>
                    <input
                      type="text"
                      value={selectedService ? (selectedService.charge * formData.quantity).toFixed(2) : ''}
                      readOnly
                      className="w-full border border-gray-300 bg-gray-100 text-gray-900 font-bold rounded-lg pl-10 pr-4 py-2.5 outline-none cursor-not-allowed text-lg"
                    />
                  </div>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-sm font-medium text-gray-700 mb-1">Notes / Reason</label>
                  <textarea
                    name="notes"
                    value={formData.notes}
                    onChange={handleChange}
                    rows="2"
                    disabled={submitting}
                    className="w-full border border-gray-300 rounded-lg px-4 py-2.5 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none resize-none"
                  ></textarea>
                </div>
              </div>

              <div className="flex justify-end pt-4 border-t border-gray-100">
                <button
                  type="submit"
                  disabled={submitting || !formData.patientId || !formData.serviceId}
                  className="bg-gray-100 hover:bg-gray-200 text-gray-800 font-medium py-2.5 px-6 rounded-lg flex items-center transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  Add to Cart
                </button>
              </div>
            </form>
          )}

          {cart.length > 0 && (
            <div className="mt-8 pt-6 border-t border-gray-200">
              <h3 className="text-lg font-bold text-gray-800 mb-4 flex items-center">
                <Package className="w-5 h-5 mr-2 text-blue-600" />
                Services Cart ({cart.length})
              </h3>
              <div className="bg-blue-50/50 rounded-xl border border-blue-100 overflow-hidden">
                <table className="w-full text-left text-sm">
                  <thead className="bg-blue-100/50">
                    <tr>
                      <th className="p-3 font-medium text-blue-900">Service</th>
                      <th className="p-3 font-medium text-blue-900 text-center">Qty</th>
                      <th className="p-3 font-medium text-blue-900 text-right">Total</th>
                      <th className="p-3 font-medium text-blue-900 text-center">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {cart.map(item => (
                      <tr key={item.id} className="border-b border-blue-50 last:border-0">
                        <td className="p-3">
                          <p className="font-medium text-gray-800">{item.serviceName}</p>
                          {item.notes && <p className="text-xs text-gray-500 truncate max-w-xs">{item.notes}</p>}
                        </td>
                        <td className="p-3 text-center">{item.quantity}</td>
                        <td className="p-3 text-right font-medium">${item.total.toFixed(2)}</td>
                        <td className="p-3 text-center">
                          <button onClick={() => handleRemoveFromCart(item.id)} className="text-red-500 hover:text-red-700 font-medium text-xs">Remove</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot className="bg-blue-50 border-t border-blue-100">
                    <tr>
                      <td colSpan="2" className="p-3 text-right font-bold text-gray-700">Grand Total:</td>
                      <td className="p-3 text-right font-bold text-blue-700 text-lg">
                        ${cart.reduce((sum, item) => sum + item.total, 0).toFixed(2)}
                      </td>
                      <td></td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="flex justify-end mt-4">
                <button
                  onClick={handleSubmitCart}
                  disabled={submitting}
                  className="bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-8 rounded-lg flex items-center transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle className="w-5 h-5 mr-2" />
                  {submitting ? 'Submitting...' : 'Submit All Charges'}
                </button>
              </div>
            </div>
          )}

        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-5 border-b border-gray-200 bg-gray-50/50">
          <h2 className="text-lg font-bold text-gray-800 flex items-center">
            <Clipboard className="w-5 h-5 mr-2 text-gray-500" />
            My Recent Service Charges
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-sm">
                <th className="p-4 font-medium border-b border-gray-200">Date & Time</th>
                <th className="p-4 font-medium border-b border-gray-200">Patient</th>
                <th className="p-4 font-medium border-b border-gray-200">Type</th>
                <th className="p-4 font-medium border-b border-gray-200">Service</th>
                <th className="p-4 font-medium border-b border-gray-200 text-center">Qty</th>
                <th className="p-4 font-medium border-b border-gray-200 text-right">Unit Price</th>
                <th className="p-4 font-medium border-b border-gray-200 text-right">Total</th>
                <th className="p-4 font-medium border-b border-gray-200 text-center">Status</th>
              </tr>
            </thead>
            <tbody className="text-sm">
              {recentCharges.length === 0 ? (
                <tr>
                  <td colSpan="8" className="p-8 text-center text-gray-500">
                    No service charges recorded yet.
                  </td>
                </tr>
              ) : (
                recentCharges.map((charge) => (
                  <tr key={charge.id} className="border-b border-gray-100 hover:bg-gray-50 transition-colors">
                    <td className="p-4 text-gray-600">
                      <div className="flex items-center">
                        <Clock className="w-4 h-4 mr-2 text-gray-400" />
                        {charge.createdAt ? new Date(charge.createdAt).toLocaleString() : '-'}
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="font-semibold text-gray-800">{charge.patientName}</div>
                      <div className="text-xs text-gray-500 flex items-center mt-1">
                        <User className="w-3 h-3 mr-1" />
                        {charge.patientId}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${charge.patientType === 'INPATIENT' ? 'bg-indigo-100 text-indigo-700' : 'bg-purple-100 text-purple-700'}`}>
                        {charge.patientType}
                      </span>
                    </td>
                    <td className="p-4 text-gray-800 font-medium">{charge.serviceType}</td>
                    <td className="p-4 text-center text-gray-600">{charge.quantity}</td>
                    <td className="p-4 text-right text-gray-600">${(charge.unitPrice || 0).toFixed(2)}</td>
                    <td className="p-4 text-right font-bold text-gray-800">${(charge.totalPrice || 0).toFixed(2)}</td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${charge.status === 'Completed' || charge.status === 'ADDED_TO_BILL' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                        {charge.status || 'PENDING'}
                      </span>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {formData.patientId && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden mt-8">
          <div className="p-5 border-b border-gray-200 bg-indigo-50/50">
            <h2 className="text-lg font-bold text-indigo-800 flex items-center">
              <FileText className="w-5 h-5 mr-2 text-indigo-500" />
              Patient Service History (Scoped Access)
            </h2>
          </div>
          <div className="p-6">
            {historyLoading ? (
               <div className="flex justify-center p-4">
                 <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-indigo-600"></div>
               </div>
            ) : patientHistory.length === 0 ? (
               <p className="text-gray-500 italic">No past service charges found for this patient in your scope.</p>
            ) : (
               <div className="space-y-4">
                 {patientHistory.map((hist) => (
                   <div key={hist.id} className="border border-gray-100 rounded-lg p-4 bg-gray-50 flex justify-between items-center">
                     <div>
                       <h4 className="font-semibold text-gray-800">{hist.serviceType}</h4>
                       <p className="text-sm text-gray-500">Recorded by: {hist.nurseName} ({hist.nurseId}) on {hist.createdAt ? new Date(hist.createdAt).toLocaleString() : '-'}</p>
                     </div>
                     <div className="text-right">
                       <span className={`inline-flex items-center px-2 py-1 rounded text-xs font-medium ${hist.status === 'Completed' || hist.status === 'ADDED_TO_BILL' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                         {hist.status || 'PENDING'}
                       </span>
                     </div>
                   </div>
                 ))}
               </div>
            )}
          </div>
        </div>
      )}
      </>
      )}
      </div>
    </NurseLayout>
  );
}
