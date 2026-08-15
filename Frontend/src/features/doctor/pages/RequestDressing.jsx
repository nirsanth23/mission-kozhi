import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft, User, Activity, AlertTriangle, FileText, CheckCircle, BedDouble, ClipboardList
} from 'lucide-react';
import axios from 'axios';
import Swal from 'sweetalert2';
import { getDoctorProfile } from '../api/doctorProfileApi';

const getAuthHeader = () => {
  try {
    const raw = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
    const session = raw ? JSON.parse(raw) : null;
    return session?.token
      ? { headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' } }
      : { headers: { 'Content-Type': 'application/json' } };
  } catch { return { headers: { 'Content-Type': 'application/json' } }; }
};

export default function RequestDressing() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [rooms, setRooms] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(true);
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Form Fields State
  const [dressingType, setDressingType] = useState('Standard Dry dressing');
  const [frequency, setFrequency] = useState('Once Daily (QD)');
  const [instructions, setInstructions] = useState('');
  const [doctor, setDoctor] = useState(null);

  // Retrieve state from router
  const fromLabel = location.state?.fromLabel || 'Consultation';
  const fromPath = location.state?.fromPath || `/doctor/patients/${id}/consultation`;
  const consultationActivity = location.state?.consultationActivity || {};
  
  const patientId = id;
  const patientName = location.state?.patientName || `Patient ${id}`;
  const diagnosis = consultationActivity?.diagnosis || 'General Care';

  useEffect(() => {
    const fetchDressingRooms = async () => {
      try {
        const response = await axios.get('/api/admin/beds', getAuthHeader());
        const allBeds = response.data || [];
        // Filter beds where departmentCategory is "Dressing & Wound Care Services"
        const dressingBeds = allBeds.filter(
          bed => bed.departmentCategory?.toLowerCase() === 'dressing & wound care services' ||
                 bed.department_category?.toLowerCase() === 'dressing & wound care services'
        );
        setRooms(dressingBeds);
      } catch (err) {
        console.error('Error fetching rooms:', err);
        Swal.fire('Error', 'Failed to load dressing rooms.', 'error');
      } finally {
        setLoadingRooms(false);
      }
    };

    const fetchDoctorProfile = async () => {
      try {
        const doc = await getDoctorProfile();
        setDoctor(doc);
      } catch (err) {
        console.error('Failed to load doctor profile:', err);
      }
    };

    fetchDressingRooms();
    fetchDoctorProfile();
  }, []);

  const handleRequest = async () => {
    if (!selectedRoom) {
      Swal.fire({
        title: 'Select a Room',
        text: 'Please select a dressing room to proceed.',
        icon: 'warning',
        confirmButtonColor: '#061E8A',
      });
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        patientId: patientId,
        patientName: patientName,
        doctorId: doctor?.doctorCode || `D${String(doctor?.id || '001').padStart(3, '0')}`,
        doctorName: doctor?.fullName || 'Doctor',
        dressingRoomId: selectedRoom.id,
        dressingRoomNumber: selectedRoom.bedNumber,
        dressingRoomName: selectedRoom.wardUnit || 'Dressing Department',
        dressingType: dressingType,
        frequency: frequency,
        instructions: instructions,
        diagnosis: diagnosis
      };

      await axios.post('/api/doctor/dressing-requests', payload, getAuthHeader());

      Swal.fire({
        title: 'Success',
        text: `Dressing request submitted to Dressing Room ${selectedRoom.bedNumber} successfully.`,
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
      navigate(fromPath, { state: location.state });
    } catch (err) {
      console.error('Error submitting dressing request:', err);
      const errorMsg = err?.response?.data?.message || err?.response?.data?.error || err?.response?.statusText || err?.message || 'Failed to submit dressing request.';
      console.error('Server response:', err?.response?.status, err?.response?.data);
      Swal.fire('Error', `Failed to submit dressing request: ${errorMsg}`, 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Breadcrumb & Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            <Link to={fromPath} className="hover:text-[#061E8A] transition-colors">{fromLabel}</Link>
            <span className="text-gray-300">›</span>
            <span className="text-[#061E8A]">Request Dressing</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Request Dressing
          </h1>
          <p className="text-sm text-gray-500 mt-1">Configure dressing order and assign to a dressing room</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Patient Info & Dressing Form */}
        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Patient Card */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider mb-4">Patient Information</h4>
            <div className="flex items-center gap-4 mb-4">
              <div className="w-14 h-14 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#4DA3D4] font-bold text-lg border border-gray-200">
                {patientName.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-gray-900">{patientName}</h3>
                <p className="text-[12px] text-gray-400 font-semibold mt-0.5">ID: {patientId}</p>
              </div>
            </div>

            <div className="bg-blue-50 rounded-xl p-4 border border-blue-100">
              <div className="flex items-center gap-2 mb-2">
                <AlertTriangle size={14} className="text-blue-600" />
                <span className="text-[11px] font-bold text-blue-700 uppercase tracking-wider">Diagnosis</span>
              </div>
              <p className="text-[13px] font-semibold text-gray-800">{diagnosis}</p>
            </div>
          </div>

          {/* Dressing Details Form */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100 flex flex-col gap-4">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider">Dressing Order Details</h4>
            
            <div className="flex flex-col gap-1.5">
              <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Dressing Type *</label>
              <select
                value={dressingType}
                onChange={(e) => setDressingType(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
              >
                <option>Standard Dry dressing</option>
                <option>Wet-to-Dry dressing</option>
                <option>Hydrocolloid dressing</option>
                <option>Aseptic wound cleansing and dressing</option>
                <option>Suture care & dressing</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Frequency *</label>
              <select
                value={frequency}
                onChange={(e) => setFrequency(e.target.value)}
                className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
              >
                <option>Once Daily (QD)</option>
                <option>Twice Daily (BID)</option>
                <option>Three times daily (TID)</option>
                <option>Every alternate day (QOD)</option>
                <option>PRN (As needed)</option>
              </select>
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Instructions</label>
              <textarea
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                placeholder="Cleanse with sterile saline, apply dressing..."
                rows={3}
                className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] resize-none"
              />
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Dressing Department Room Selection */}
        <div className="lg:col-span-7 flex flex-col gap-5">
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100 min-h-[400px]">
            <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
              <h4 className="text-[15px] font-bold text-gray-900 flex items-center gap-2">
                <ClipboardList size={18} className="text-[#061E8A]" />
                Select Dressing Room
              </h4>
            </div>

            {loadingRooms ? (
              <div className="flex items-center justify-center h-32">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-3 border-[#061E8A] border-t-transparent" />
              </div>
            ) : rooms.length === 0 ? (
              <div className="bg-orange-50 border border-orange-200 text-orange-700 p-4 rounded-xl text-sm font-medium text-center">
                No dressing rooms found in database. Contact administrator to configure dressing rooms.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {rooms.map((room) => (
                  <div
                    key={room.id}
                    onClick={() => setSelectedRoom(room)}
                    className={`cursor-pointer border-2 rounded-xl p-4 transition-all ${
                      selectedRoom?.id === room.id
                        ? 'border-[#061E8A] bg-blue-50 shadow-sm'
                        : 'border-gray-200 hover:border-blue-200 hover:bg-gray-55'
                    }`}
                  >
                    <div className="flex justify-between items-start mb-2">
                      <h5 className={`font-bold text-[14px] ${selectedRoom?.id === room.id ? 'text-[#061E8A]' : 'text-gray-800'}`}>
                        Dressing Room {room.bedNumber}
                      </h5>
                      {selectedRoom?.id === room.id && <CheckCircle size={16} className="text-[#061E8A]" />}
                    </div>
                    <div className="flex flex-col gap-1 mt-3">
                      <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 w-fit">
                        {room.wardUnit || 'Dressing'}
                      </span>
                      <span className="text-[11px] font-medium text-gray-400">
                        Status: <span className={room.status?.toLowerCase() === 'available' ? 'text-green-600 font-bold' : 'text-amber-600 font-bold'}>{room.status}</span>
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Footer Actions */}
          <div className="flex justify-between items-center bg-white rounded-[1.5rem] p-5 shadow-sm border border-gray-100">
            <button
              onClick={() => navigate(fromPath, { state: location.state })}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-bold text-[12px] transition-colors outline-none bg-transparent"
            >
              <ArrowLeft size={14} />
              Cancel
            </button>
            <button
              onClick={handleRequest}
              disabled={submitting || !selectedRoom}
              className="bg-[#061E8A] hover:opacity-90 text-white px-8 py-2.5 rounded-xl font-bold text-[13px] transition-all shadow-sm outline-none disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? 'Submitting...' : 'Request Dressing'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
