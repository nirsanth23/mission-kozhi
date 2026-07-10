import React, { useState, useEffect } from 'react';
import { Package, Plus, DollarSign, Clock, User, Clipboard, CheckCircle, AlertTriangle } from 'lucide-react';
import { nurseInpatientService } from '../api/nurseInpatientService';
import { getServices, getMyServiceCharges, createServiceCharge } from '../api/nurseServiceChargesApi';

export default function NurseServiceCharges() {
  const [activeTab, setActiveTab] = useState(0);
  const [patients, setPatients] = useState([]);
  const [services, setServices] = useState([]);
  const [recentCharges, setRecentCharges] = useState([]);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState('');

  const [formData, setFormData] = useState({
    patientId: '',
    serviceId: '',
    quantity: 1,
    notes: ''
  });

  const patientType = activeTab === 0 ? 'INPATIENT' : 'OUTPATIENT';

  useEffect(() => {
    fetchInitialData();
  }, [activeTab]);

  const fetchInitialData = async () => {
    setLoading(true);
    setError(null);
    try {
      let pts = [];
      if (patientType === 'INPATIENT') {
        pts = await nurseInpatientService.getInpatients();
      } else {
        pts = await nurseInpatientService.getOutpatients();
      }
      setPatients(pts || []);

      const svcs = await getServices(patientType);
      setServices(svcs || []);

      const charges = await getMyServiceCharges();
      setRecentCharges(charges || []);

      setFormData({
        patientId: '',
        serviceId: '',
        quantity: 1,
        notes: ''
      });
    } catch (err) {
      console.error(err);
      setError('Failed to load required data.');
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.patientId || !formData.serviceId || formData.quantity < 1) {
      setError('Please fill all required fields correctly.');
      return;
    }

    setSubmitting(true);
    setError(null);
    setSuccess('');
    try {
      await createServiceCharge({
        patientId: formData.patientId,
        patientType: patientType,
        serviceId: formData.serviceId,
        quantity: formData.quantity,
        notes: formData.notes
      });
      setSuccess('Service charge successfully recorded.');
      fetchInitialData(); 
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.message || 'Failed to submit service charge. Ensure the patient is in your scope.');
    } finally {
      setSubmitting(false);
    }
  };

  const selectedService = services.find(s => s.id.toString() === formData.serviceId);

  return (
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

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 mb-8 overflow-hidden">
        <div className="flex border-b border-gray-200">
          <button
            className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 0 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/30' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => setActiveTab(0)}
          >
            Inpatient Services
          </button>
          <button
            className={`flex-1 py-4 text-center font-medium transition-colors ${activeTab === 1 ? 'text-blue-600 border-b-2 border-blue-600 bg-blue-50/30' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'}`}
            onClick={() => setActiveTab(1)}
          >
            Outpatient Services
          </button>
        </div>

        <div className="p-6">
          <h2 className="text-lg font-semibold text-gray-800 mb-6">
            Record New {patientType === 'INPATIENT' ? 'Inpatient' : 'Outpatient'} Service
          </h2>

          {loading ? (
            <div className="flex justify-center p-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Select Patient *</label>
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
                  {patients.length === 0 && <p className="text-xs text-red-500 mt-1">No allowed patients found</p>}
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
                  className="bg-blue-600 hover:bg-blue-700 text-white font-medium py-2.5 px-6 rounded-lg flex items-center transition-colors shadow-sm disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-5 h-5 mr-2" />
                  {submitting ? 'Recording...' : 'Add Service Charge'}
                </button>
              </div>
            </form>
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
    </div>
  );
}
