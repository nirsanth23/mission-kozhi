import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { Utensils, CheckCircle, Clock } from 'lucide-react';
import { useNurseProfile } from '../context/NurseProfileContext';
import Swal from 'sweetalert2';

const NurseFoodRequest = () => {
  const { profile, assignmentType, hasReliableContext } = useNurseProfile();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    mealType: 'LUNCH',
    patientCount: 0,
    specialInstructions: ''
  });

  const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();

  useEffect(() => {
    if (profile?.nurseId) {
      fetchRequests();
    }
  }, [profile]);

  const fetchRequests = async () => {
    try {
      setLoading(true);
      const res = await axios.get(`${API_BASE_URL}/api/nurse/food-requests/my-scope?nurseId=${profile.nurseId}`);
      setRequests(res.data);
    } catch (err) {
      console.error("Error fetching food requests:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (formData.patientCount <= 0) return Swal.fire("Please enter a valid patient count.");
    try {
      await axios.post(`${API_BASE_URL}/api/nurse/food-requests?nurseId=${profile.nurseId}`, formData);
      setFormData({ mealType: 'LUNCH', patientCount: 0, specialInstructions: '' });
      fetchRequests();
    } catch (err) {
      Swal.fire("Failed to create request: " + (err.response?.data || err.message));
    }
  };

  const handleMarkReceived = async (id) => {
    try {
      await axios.patch(`${API_BASE_URL}/api/nurse/food-requests/${id}/received?nurseId=${profile.nurseId}`);
      fetchRequests();
    } catch (err) {
      Swal.fire("Failed to mark received: " + (err.response?.data || err.message));
    }
  };

  if (!hasReliableContext || (!['WARD_INCHARGE_NURSE', 'ICU_INCHARGE_NURSE'].includes(assignmentType))) {
    return (
      <div className="p-8 text-center bg-white rounded-2xl shadow-sm">
        <h2 className="text-xl font-bold text-red-600 mb-2">Access Denied</h2>
        <p className="text-gray-500">Only Ward or ICU In-charge nurses can manage food requests.</p>
      </div>
    );
  }

  return (
    <div className="p-6 bg-gray-50/50 min-h-[calc(100vh-80px)] rounded-3xl font-['Inter',sans-serif]">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-gray-900 mb-2 flex items-center gap-3">
          <Utensils className="w-8 h-8 text-indigo-600" /> 
          Food Requests
        </h1>
        <p className="text-gray-500 font-medium text-sm flex items-center gap-2">
          Scope: <span className="bg-indigo-100 text-indigo-700 px-2 py-0.5 rounded-md">{profile?.wardNumber || profile?.targetName || 'Assigned Unit'}</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-1">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm sticky top-6">
            <h2 className="text-xl font-bold text-gray-800 mb-6">Create Request</h2>
            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Meal Type</label>
                <select 
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
                  value={formData.mealType}
                  onChange={e => setFormData({...formData, mealType: e.target.value})}
                >
                  <option value="BREAKFAST">Breakfast</option>
                  <option value="LUNCH">Lunch</option>
                  <option value="DINNER">Dinner</option>
                  <option value="SNACK">Snack</option>
                  <option value="OTHER">Other</option>
                </select>
              </div>
              
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Patient Count</label>
                <input 
                  type="number"
                  min="1"
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 text-sm font-medium"
                  value={formData.patientCount}
                  onChange={e => setFormData({...formData, patientCount: parseInt(e.target.value) || 0})}
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase tracking-wider mb-2">Special Instructions</label>
                <textarea 
                  rows="3"
                  className="w-full bg-gray-50 border-none rounded-xl px-4 py-3 focus:ring-2 focus:ring-indigo-500 text-sm"
                  placeholder="E.g., 2 diabetic, 1 low salt..."
                  value={formData.specialInstructions}
                  onChange={e => setFormData({...formData, specialInstructions: e.target.value})}
                ></textarea>
              </div>

              <button 
                type="submit"
                className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold py-3 rounded-xl transition-all shadow-md shadow-indigo-200 mt-2"
              >
                Submit Request
              </button>
            </form>
          </div>
        </div>

        <div className="lg:col-span-2">
          <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm min-h-[500px]">
            <h2 className="text-xl font-bold text-gray-800 mb-6 flex justify-between items-center">
              Recent Requests
              {loading && <span className="text-xs text-indigo-500 font-medium">Refreshing...</span>}
            </h2>
            
            <div className="space-y-4">
              {requests.length === 0 && !loading && (
                <div className="text-center py-12 text-gray-400 font-medium">
                  No food requests found for your scope.
                </div>
              )}
              {requests.map(req => (
                <div key={req.id} className="p-5 rounded-2xl border border-gray-100 hover:border-indigo-100 hover:shadow-md transition-all group flex flex-col md:flex-row gap-4 justify-between items-start md:items-center">
                  <div>
                    <div className="flex items-center gap-3 mb-1">
                      <span className="font-bold text-gray-800 text-lg">{req.mealType}</span>
                      <span className={`text-[10px] font-bold px-2 py-1 rounded-full ${
                        req.status === 'PENDING' ? 'bg-amber-100 text-amber-700' : 'bg-green-100 text-green-700'
                      }`}>
                        {req.status}
                      </span>
                    </div>
                    <p className="text-sm text-gray-500 font-medium mb-2">
                      <Clock className="w-3 h-3 inline mr-1" />
                      {req.requestDate} {req.requestTime} • {req.patientCount} Patients
                    </p>
                    {req.specialInstructions && (
                      <p className="text-xs text-gray-400 bg-gray-50 p-2 rounded-lg border border-gray-100 inline-block">
                        <span className="font-bold text-gray-500">Note:</span> {req.specialInstructions}
                      </p>
                    )}
                  </div>
                  
                  {req.status === 'PENDING' && (
                    <button 
                      onClick={() => handleMarkReceived(req.id)}
                      className="px-4 py-2 bg-green-50 hover:bg-green-100 text-green-700 font-bold text-sm rounded-lg transition-colors flex items-center gap-2 border border-green-200"
                    >
                      <CheckCircle className="w-4 h-4" />
                      Mark Received
                    </button>
                  )}
                  {req.status === 'RECEIVED' && (
                    <div className="text-xs text-green-600 font-bold bg-green-50 px-3 py-1.5 rounded-lg flex items-center gap-1">
                      <CheckCircle className="w-4 h-4" />
                      Received at {req.receivedTime}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default NurseFoodRequest;
