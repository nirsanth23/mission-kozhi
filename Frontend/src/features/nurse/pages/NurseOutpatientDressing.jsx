import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNurseProfile } from '../context/NurseProfileContext';
import { getOutpatientDressingRequests, updateDressingRequestStatus } from '../api/nurseDressingRequestApi';
import NurseLayout from '../component/layout/NurseLayout';
import NurseDutyBlock from "../components/NurseDutyBlock";
import { ClipboardList, Clock, CheckCircle, ChevronRight, User, Stethoscope, FileText, Activity, DollarSign } from 'lucide-react';
import toast from 'react-hot-toast';
import AdminConfirmModal from '../../admin/components/AdminConfirmModal';

export default function NurseOutpatientDressing() {
  const navigate = useNavigate();
  const {  profile, assignedWardCode , nurseContext } = useNurseProfile();
  const [requests, setRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [confirmModal, setConfirmModal] = useState({ isOpen: false, requestId: null });
  const [confirmCompleteModal, setConfirmCompleteModal] = useState({ isOpen: false, request: null });

  // Fallback to "Dressing-109" if undefined for testing, but typically assignedWard or assignedWardCode
  const roomName = assignedWardCode || "Dressing/Wound Care unit";

  useEffect(() => {
    if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') return;
    fetchRequests();
  }, [roomName]);

  const fetchRequests = async () => {
    setLoading(true);
    try {
      // If roomName is exactly "Dressing/Wound Care unit", the doctor might have saved it differently. 
      // We will try fetching for the exact string first.
      const data = await getOutpatientDressingRequests(roomName);
      setRequests(data);
    } catch (error) {
      console.error("Failed to fetch dressing requests", error);
    } finally {
      setLoading(false);
    }
  };

  const dispatchNotification = () => window.dispatchEvent(new CustomEvent('nurse_notifications_updated'));

  const handleAccept = async (id) => {
    try {
      await updateDressingRequestStatus(id, 'Accepted');
      // Update local state
      setRequests(requests.map(req => req.id === id ? { ...req, status: 'Accepted' } : req));
      toast.success('Request Accepted');
      dispatchNotification();
      setConfirmModal({ isOpen: false, requestId: null });
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to accept request');
      setConfirmModal({ isOpen: false, requestId: null });
    }
  };

  const handleComplete = async (request) => {
    try {
      await updateDressingRequestStatus(request.id, 'Completed');
      // Update local state to remove from accepted list
      setRequests(requests.filter(req => req.id !== request.id));
      toast.success('Dressing Completed');
      dispatchNotification();
      setConfirmCompleteModal({ isOpen: false, request: null });
    } catch (error) {
      toast.error('Failed to complete request');
      setConfirmCompleteModal({ isOpen: false, request: null });
    }
  };

  const handleAddCharges = (request) => {
    navigate(`/nurse/service-charges?patientId=${request.patientId}&mode=multiple&dressingRequestId=${request.id}`);
  };

  const pendingRequests = requests.filter(r => r.status === 'Pending');
  const acceptedRequests = requests.filter(r => r.status === 'Accepted');
  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { return <NurseLayout><div className="p-8 max-w-7xl mx-auto space-y-6"><NurseDutyBlock /></div></NurseLayout>; }



  return (
    <NurseLayout>
      <div className="space-y-6 max-w-7xl mx-auto font-sans">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-[#061E8A] tracking-tight flex items-center gap-2.5">
              <ClipboardList className="text-[#061E8A]" size={24} />
              Outpatient Dressing Requests
            </h1>
            <p className="text-xs text-slate-500 font-medium mt-1 flex items-center gap-2">
              <Activity size={14} />
              Manage outpatient dressing requests assigned to <strong className="text-slate-700">{roomName}</strong>
            </p>
          </div>
        </div>

        {loading ? (
          <div className="flex justify-center items-center h-64">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#061E8A]"></div>
          </div>
        ) : (
          <div className="space-y-8">
            
            {/* Accepted / In Progress Requests */}
            {acceptedRequests.length > 0 && (
              <section>
                <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                  <Clock className="text-amber-500" /> 
                  Currently Accepted & In Progress
                </h2>
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {acceptedRequests.map(req => (
                    <div key={req.id} className="bg-white rounded-2xl p-6 shadow-lg border border-amber-200 relative overflow-hidden">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500"></div>
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <div className="flex items-center gap-2 text-sm text-gray-500 mb-1">
                            <span>Request ID: {req.requestId}</span>
                            <span>•</span>
                            <span>{new Date(req.createdAt).toLocaleString()}</span>
                          </div>
                          <h3 className="text-xl font-bold text-[#0F2E6B]">{req.patientName}</h3>
                          <p className="text-sm text-gray-600 flex items-center gap-1 mt-1">
                            <User size={14} /> ID: {req.patientId}
                          </p>
                        </div>
                        <span className="px-3 py-1 bg-amber-100 text-amber-800 rounded-full text-xs font-bold uppercase tracking-wider">
                          Accepted
                        </span>
                      </div>

                      <div className="bg-gray-50 rounded-xl p-4 mb-6 space-y-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Doctor</p>
                            <p className="text-sm font-medium flex items-center gap-1">
                              <Stethoscope size={14} className="text-gray-400" />
                              {req.doctorName || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Dressing Type</p>
                            <p className="text-sm font-medium text-[#061E8A] bg-[#061E8A]/10 px-2 py-0.5 rounded inline-block">
                              {req.dressingType}
                            </p>
                          </div>
                        </div>
                        {req.diagnosis && (
                          <div>
                            <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Diagnosis</p>
                            <p className="text-sm text-gray-800">{req.diagnosis}</p>
                          </div>
                        )}
                        {req.instructions && (
                          <div>
                            <p className="text-xs text-gray-500 uppercase tracking-wider font-bold mb-1">Instructions / Notes</p>
                            <p className="text-sm text-gray-800 flex items-start gap-2 bg-yellow-50 p-3 rounded-lg border border-yellow-100">
                              <FileText size={16} className="text-yellow-600 mt-0.5 flex-shrink-0" />
                              {req.instructions}
                            </p>
                          </div>
                        )}
                      </div>

                        <div className="flex justify-end gap-3 mt-4">
                          <button 
                            onClick={() => handleAddCharges(req)}
                            className="bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 px-4 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors shadow-sm"
                          >
                            <DollarSign size={18} />
                            Add Charges
                          </button>
                          <button 
                            onClick={() => setConfirmCompleteModal({ isOpen: true, request: req })}
                            className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-lg font-bold flex items-center gap-2 transition-colors shadow-sm"
                          >
                            <CheckCircle size={18} />
                            Complete
                          </button>
                        </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Pending Requests */}
            <section>
              <h2 className="text-xl font-bold text-gray-800 mb-4 flex items-center gap-2">
                <ClipboardList className="text-gray-500" /> 
                New / Pending Requests ({pendingRequests.length})
              </h2>
              
              {pendingRequests.length === 0 ? (
                <div className="bg-gray-50 border border-dashed border-gray-300 rounded-2xl p-12 text-center">
                  <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mx-auto mb-4 shadow-sm">
                    <CheckCircle className="text-emerald-500" size={32} />
                  </div>
                  <h3 className="text-lg font-bold text-gray-700">No Pending Requests</h3>
                  <p className="text-gray-500 mt-1">You're all caught up! There are no new outpatient dressing requests.</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pendingRequests.map(req => (
                    <div key={req.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-200 hover:shadow-md transition-shadow relative overflow-hidden group">
                      <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
                      
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-xs text-gray-400">{new Date(req.createdAt).toLocaleString()}</span>
                        <span className="px-2 py-0.5 bg-blue-50 text-blue-700 rounded text-xs font-bold uppercase tracking-wider">
                          New
                        </span>
                      </div>
                      
                      <h3 className="text-lg font-bold text-[#0F2E6B] truncate">{req.patientName}</h3>
                      <p className="text-sm text-gray-500 flex items-center gap-1 mb-4">
                        <User size={14} /> {req.patientId}
                      </p>

                      <div className="bg-[#F3F7FA] rounded-lg p-3 mb-5">
                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Requested By</p>
                        <p className="text-sm font-medium mb-2">{req.doctorName || 'Doctor'}</p>
                        
                        <p className="text-xs text-gray-500 font-bold uppercase mb-1">Type</p>
                        <p className="text-sm font-medium truncate">{req.dressingType}</p>
                      </div>

                      <button 
                        onClick={() => setConfirmModal({ isOpen: true, requestId: req.id })}
                        className="w-full bg-[#061E8A] hover:bg-[#041566] text-white py-2.5 rounded-lg font-bold transition-colors"
                      >
                        Accept Request
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </section>

          </div>
        )}
      </div>

      <AdminConfirmModal
        open={confirmModal.isOpen}
        onCancel={() => setConfirmModal({ isOpen: false, requestId: null })}
        onConfirm={() => handleAccept(confirmModal.requestId)}
        title="Accept Dressing Request"
        message="Are you sure you want to accept this request? You will be responsible for completing it."
        confirmText="Accept"
        iconType="question"
        confirmColor="bg-[#061E8A] hover:bg-[#041566] focus:ring-blue-500/20"
      />

      <AdminConfirmModal
        open={confirmCompleteModal.isOpen}
        onCancel={() => setConfirmCompleteModal({ isOpen: false, request: null })}
        onConfirm={() => handleComplete(confirmCompleteModal.request)}
        title="Complete Dressing Request"
        message="Are you sure you want to mark this dressing request as complete? The patient will be removed from the active queue."
        confirmText="Complete"
        iconType="success"
        confirmColor="bg-emerald-600 hover:bg-emerald-700 focus:ring-emerald-500/20"
      />
    </NurseLayout>
  );
}
