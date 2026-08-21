import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNurseProfile } from '../context/NurseProfileContext';
import { getOutpatientDressingRequests, updateDressingRequestStatus } from '../api/nurseDressingRequestApi';
import NurseLayout from '../component/layout/NurseLayout';
import NurseDutyBlock from "../components/NurseDutyBlock";
import { ClipboardList, Clock, CheckCircle, ChevronRight, User, Stethoscope, FileText, Activity, DollarSign, CheckCheck } from 'lucide-react';
import NurseConfirmModal from '../component/common/NurseConfirmModal';
import NursePageHeader from '../components/common/NursePageHeader';
import NurseBadge from '../components/common/NurseBadge';
import NurseEmptyState from '../components/common/NurseEmptyState';
import { customSwal } from "../../../utils/customSwal";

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
      setRequests(requests.map(req => req.id === id ? { ...req, status: 'Accepted' } : req));
      customSwal.fire({ title: 'Success', text: 'Request Accepted', icon: 'success' });
      dispatchNotification();
      setConfirmModal({ isOpen: false, requestId: null });
    } catch (error) {
      customSwal.fire({ title: 'Error', text: error.response?.data?.message || 'Failed to accept request', icon: 'error' });
      setConfirmModal({ isOpen: false, requestId: null });
    }
  };

  const handleComplete = async (request) => {
    try {
      await updateDressingRequestStatus(request.id, 'Completed');
      setRequests(requests.filter(req => req.id !== request.id));
      customSwal.fire({ title: 'Success', text: 'Dressing Completed', icon: 'success' });
      dispatchNotification();
      setConfirmCompleteModal({ isOpen: false, request: null });
    } catch (error) {
      customSwal.fire({ title: 'Error', text: 'Failed to complete request', icon: 'error' });
      setConfirmCompleteModal({ isOpen: false, request: null });
    }
  };

  const handleAddCharges = (request) => {
    navigate(`/nurse/service-charges?patientId=${request.patientId}&mode=multiple&dressingRequestId=${request.id}`);
  };

  const pendingRequests = requests.filter(r => r.status === 'Pending');
  const acceptedRequests = requests.filter(r => r.status === 'Accepted');

  if (nurseContext?.dutyContextStatus && nurseContext.dutyContextStatus !== 'ACTIVE') { 
    return (
      <NurseLayout>
        <div className="max-w-7xl mx-auto flex flex-col gap-6">
          <NursePageHeader title="Outpatient Dressing Requests" subtitle="Manage outpatient dressing requests" />
          <NurseDutyBlock />
        </div>
      </NurseLayout>
    ); 
  }

  return (
    <NurseLayout>
      <div className="max-w-7xl mx-auto flex flex-col gap-6">
        
        {/* ================= HEADER ================= */}
        <NursePageHeader 
          title="Outpatient Dressing Requests"
          subtitle={`Manage outpatient dressing requests assigned to ${roomName}`}
        />

        {loading ? (
          <div className="py-12 flex justify-center items-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#061E8A]"></div>
          </div>
        ) : (
          <div className="flex flex-col gap-8">
            
            {/* Accepted / In Progress Requests */}
            {acceptedRequests.length > 0 && (
              <section className="flex flex-col gap-4">
                <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                  <Clock size={20} className="text-amber-500" />
                  <h2 className="text-lg font-bold text-slate-800">Currently Accepted & In Progress</h2>
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  {acceptedRequests.map(req => (
                    <div key={req.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 relative overflow-hidden group hover:shadow-md transition-shadow">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-amber-500"></div>
                      
                      <div className="flex justify-between items-start mb-4">
                        <div>
                          <div className="flex items-center gap-2 text-xs font-semibold text-slate-400 mb-1">
                            <span>Req: {req.requestId}</span>
                            <span>•</span>
                            <span>{new Date(req.createdAt).toLocaleString()}</span>
                          </div>
                          <h3 className="text-lg font-bold text-slate-900 group-hover:text-[#061E8A] transition-colors">{req.patientName}</h3>
                          <p className="text-sm text-slate-500 font-medium flex items-center gap-1 mt-0.5">
                            <User size={14} /> ID: {req.patientId}
                          </p>
                        </div>
                        <NurseBadge status="Accepted" />
                      </div>

                      <div className="bg-slate-50 rounded-xl p-4 mb-6 border border-slate-100 flex flex-col gap-3">
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Doctor</p>
                            <p className="text-sm font-semibold text-slate-700 flex items-center gap-1.5">
                              <Stethoscope size={14} className="text-slate-400" />
                              {req.doctorName || 'N/A'}
                            </p>
                          </div>
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Dressing Type</p>
                            <p className="text-sm font-semibold text-[#061E8A] bg-[#EAF6FF] px-2 py-0.5 rounded inline-block">
                              {req.dressingType}
                            </p>
                          </div>
                        </div>
                        {req.diagnosis && (
                          <div>
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">Diagnosis</p>
                            <p className="text-sm font-medium text-slate-800">{req.diagnosis}</p>
                          </div>
                        )}
                        {req.instructions && (
                          <div className="pt-2">
                            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1.5">Instructions / Notes</p>
                            <div className="text-sm font-medium text-amber-900 flex items-start gap-2 bg-amber-50 p-3 rounded-xl border border-amber-100">
                              <FileText size={16} className="text-amber-500 mt-0.5 shrink-0" />
                              <p className="leading-relaxed">{req.instructions}</p>
                            </div>
                          </div>
                        )}
                      </div>

                      <div className="flex justify-end gap-3 mt-4">
                        <button 
                          onClick={() => handleAddCharges(req)}
                          className="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 px-4 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors shadow-sm"
                        >
                          <DollarSign size={16} /> Add Charges
                        </button>
                        <button 
                          onClick={() => setConfirmCompleteModal({ isOpen: true, request: req })}
                          className="bg-emerald-600 hover:bg-emerald-700 text-white px-5 py-2 rounded-xl text-sm font-bold flex items-center gap-2 transition-colors shadow-sm"
                        >
                          <CheckCircle size={16} /> Complete
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Pending Requests */}
            <section className="flex flex-col gap-4">
              <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
                <ClipboardList size={20} className="text-slate-500" /> 
                <h2 className="text-lg font-bold text-slate-800">New / Pending Requests ({pendingRequests.length})</h2>
              </div>
              
              {pendingRequests.length === 0 ? (
                <NurseEmptyState 
                  icon={CheckCheck} 
                  title="No Pending Requests" 
                  description="You're all caught up! There are no new outpatient dressing requests." 
                />
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {pendingRequests.map(req => (
                    <div key={req.id} className="bg-white rounded-2xl p-6 shadow-sm border border-slate-200 hover:shadow-md transition-shadow relative overflow-hidden flex flex-col h-full group">
                      <div className="absolute top-0 left-0 w-1.5 h-full bg-[#061E8A]"></div>
                      
                      <div className="flex justify-between items-start mb-3">
                        <span className="text-[10px] font-bold text-slate-400 tracking-wider uppercase">{new Date(req.createdAt).toLocaleString()}</span>
                        <NurseBadge status="Pending" />
                      </div>
                      
                      <h3 className="text-base font-bold text-slate-900 group-hover:text-[#061E8A] transition-colors truncate">{req.patientName}</h3>
                      <p className="text-xs text-slate-500 font-medium flex items-center gap-1 mb-4 mt-0.5">
                        <User size={12} /> {req.patientId}
                      </p>

                      <div className="bg-slate-50 rounded-xl p-4 mb-5 border border-slate-100 flex-1 flex flex-col gap-3">
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Requested By</p>
                          <p className="text-sm font-semibold text-slate-800">{req.doctorName || 'Doctor'}</p>
                        </div>
                        <div>
                          <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Type</p>
                          <p className="text-sm font-semibold text-[#061E8A] truncate">{req.dressingType}</p>
                        </div>
                      </div>

                      <button 
                        onClick={() => setConfirmModal({ isOpen: true, requestId: req.id })}
                        className="w-full bg-[#061E8A] hover:bg-[#04155f] text-white py-2.5 rounded-xl text-sm font-bold transition-colors shadow-sm mt-auto"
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

      <NurseConfirmModal
        open={confirmModal.isOpen}
        onCancel={() => setConfirmModal({ isOpen: false, requestId: null })}
        onConfirm={() => handleAccept(confirmModal.requestId)}
        title="Accept Dressing Request"
        message="Are you sure you want to accept this request? You will be responsible for completing it."
        confirmText="Accept"
        iconType="question"
        confirmColor="bg-[#061E8A] hover:bg-[#04155f] focus:ring-blue-500/20"
      />

      <NurseConfirmModal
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
