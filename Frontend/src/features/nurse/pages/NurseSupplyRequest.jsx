import React, { useState, useEffect } from 'react';
import { 
  getNurseContext, 
  getNurseSupplyItems, 
  createNurseSupplyRequest, 
  getMyNurseSupplyRequests 
} from '../../../services/nurseService';
import { ShieldAlert, PackageSearch, RefreshCw } from 'lucide-react';
import NurseLayout from '../component/layout/NurseLayout';

const ALLOWED_ROLES = [
  'WARD_INCHARGE_NURSE',
  'ICU_NURSE',
  'OT_NURSE',
  'DRESSING_NURSE',
  'OUTPATIENT_NURSE'
];

const NurseSupplyRequest = () => {
  const [context, setContext] = useState(null);
  const [loadingContext, setLoadingContext] = useState(true);
  
  const [items, setItems] = useState([]);
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  
  const [formData, setFormData] = useState({
    itemId: '',
    quantity: '',
    reason: '',
    priority: 'ROUTINE'
  });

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
      const [itemsRes, requestsRes] = await Promise.all([
        getNurseSupplyItems(),
        getMyNurseSupplyRequests()
      ]);
      setItems(itemsRes.data || []);
      setRequests(requestsRes.data || []);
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
      
      // Refresh requests
      const reqRes = await getMyNurseSupplyRequests();
      setRequests(reqRes.data || []);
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
                <select 
                  name="itemId" 
                  value={formData.itemId}
                  onChange={handleInputChange}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-indigo-500 outline-none"
                  required
                >
                  <option value="">-- Choose an item --</option>
                  {items.map(item => (
                    <option key={item.id} value={item.id}>
                      {item.name} {item.category ? `(${item.category})` : ''} - Available: {item.availableStock || 0} {item.unit || ''}
                    </option>
                  ))}
                </select>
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
                    {requests.map((req) => (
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
