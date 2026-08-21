import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation, Link } from 'react-router-dom';
import {
  ArrowLeft, User, Activity, AlertTriangle, FileText, CheckCircle, BedDouble
} from 'lucide-react';
import axios from 'axios';
import Swal from '../utils/DoctorSwal';
import { admitToWard, getDoctorRoster } from '../api/inpatientApi';
import { getDoctorProfile } from '../api/doctorProfileApi';

const getAuthHeader = () => {
  try {
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session'));
    return session?.token ? { headers: { Authorization: `Bearer ${session.token}` } } : {};
  } catch { return {}; }
};

export default function AdmitToWard() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [wards, setWards] = useState([]);
  const [loadingWards, setLoadingWards] = useState(true);
  const [selectedWard, setSelectedWard] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sortOption, setSortOption] = useState('name');
  const [patientDetails, setPatientDetails] = useState(null);
  const [reason, setReason] = useState('');

  // Retrieve state from router
  const fromLabel = location.state?.fromLabel || 'Consultation';
  const fromPath = location.state?.fromPath || `/doctor/patients/${id}/consultation`;
  const consultationActivity = location.state?.consultationActivity || {};
  
  // Try to use passed patient info or fallback to ID
  const patientId = id;
  const patientName = location.state?.patientName || `Patient ${id}`;
  const diagnosis = consultationActivity?.diagnosis || '';
  const doctor = location.state?.doctor || null;
  const visitId = location.state?.visitId || null;
  const isInpatient = location.state?.isInpatient || false;

  useEffect(() => {

    const fetchWards = async () => {
      try {
        const response = await axios.get('/api/admin/wards', getAuthHeader());
        const activeWards = (response.data || []).filter(w => 
          (w.status || 'Active').toLowerCase() !== 'inactive' && !w.isDeactivated
        );
        setWards(activeWards);
      } catch (err) {
        console.error('Error fetching wards:', err);
        Swal.fire('Error', 'Failed to load wards.', 'error');
      } finally {
        setLoadingWards(false);
      }
    };

    const fetchPatientInfo = async () => {
      try {
        const profile = await getDoctorProfile();
        const doctorCode = profile?.doctorCode || `D${String(profile?.id || '001').padStart(3, '0')}`;
        const roster = await getDoctorRoster(doctorCode);
        const match = (roster?.active || []).find(p => p.patientId === id);
        if (match) {
          setPatientDetails(match);
        }
      } catch (err) {
        console.error('Error fetching patient info:', err);
      }
    };

    fetchWards();
    if (isInpatient) {
      fetchPatientInfo();
    }
  }, [diagnosis, isInpatient, navigate, fromPath, location.state, id]);

  const handleAdmit = async () => {
    if (!selectedWard) {
      Swal.fire({
        title: 'Select a Ward',
        text: 'Please select a ward to admit the patient to.',
        icon: 'warning',
        confirmButtonColor: '#061E8A',
      });
      return;
    }

    const result = await Swal.fire({
      title: isInpatient ? 'Confirm Move?' : 'Confirm Admission?',
      text: isInpatient ? `Are you sure you want to move this patient to ${selectedWard}?` : `Are you sure you want to admit this patient to ${selectedWard}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      cancelButtonColor: '#6B7280',
      confirmButtonText: isInpatient ? 'Yes, Move' : 'Yes, Admit',
    });

    if (!result.isConfirmed) return;

    setSubmitting(true);
    try {
      await admitToWard({
        patientId: patientId,
        patientName: patientName,
        diagnosis: reason || (isInpatient ? 'Moved Ward' : 'General Observation'),
        ward: selectedWard,
        doctorId: doctor?.doctorCode || `D${String(doctor?.id || '001').padStart(3, '0')}`,
        doctorName: doctor?.fullName || 'Doctor',
        visitId: visitId,
      });
      
      Swal.fire({
        title: isInpatient ? 'Moved' : 'Admitted',
        text: isInpatient ? 'Patient has been successfully moved.' : 'Patient has been successfully admitted.',
        icon: 'success',
        timer: 1500,
        showConfirmButton: false
      });
      navigate(fromPath, { state: location.state });
    } catch (err) {
      console.error('Error admitting/moving patient:', err);
      Swal.fire('Error', isInpatient ? 'Failed to move patient. Please try again.' : 'Failed to admit patient. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const sortedWards = [...wards].sort((a, b) => {
    if (sortOption === 'name') return (a.name || '').localeCompare(b.name || '');
    if (sortOption === 'category') return (a.category || '').localeCompare(b.category || '');
    if (sortOption === 'floor') return (a.floor || '').localeCompare(b.floor || '');
    return 0;
  });

  // Filter out current ward from selectable options if moving ward
  const selectableWards = sortedWards.filter(
    ward => ward.name !== (patientDetails?.ward || '')
  );

  // Separate ICU & Critical Care (category matches 'Emergency & Critical Care') from clinical department wards
  const icuWards = selectableWards.filter(
    ward => ward.departmentCategory?.toLowerCase() === 'emergency & critical care' ||
            ward.department_category?.toLowerCase() === 'emergency & critical care'
  );

  const otherWards = selectableWards.filter(
    ward => ward.departmentCategory?.toLowerCase() !== 'emergency & critical care' &&
            ward.department_category?.toLowerCase() !== 'emergency & critical care'
  );

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Breadcrumb & Header */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            <Link to={fromPath} className="hover:text-[#061E8A] transition-colors">{fromLabel}</Link>
            <span className="text-gray-300">›</span>
            <span className="text-[#061E8A]">{isInpatient ? 'Move Ward' : 'Admit to Ward'}</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            {isInpatient ? 'Move Ward' : 'Admit to Ward'}
          </h1>
          <p className="text-sm text-gray-500 mt-1">{isInpatient ? 'Move patient to a different ward' : 'Assign patient to a specific ward'}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT: Patient Summary */}
        <div className="lg:col-span-4 flex flex-col gap-5">
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider mb-4">Patient Information</h4>
            <div className="flex items-center gap-4 mb-5">
              <div className="w-14 h-14 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#4DA3D4] font-bold text-lg border border-gray-200">
                {patientName.substring(0, 2).toUpperCase()}
              </div>
              <div>
                <h3 className="text-[16px] font-bold text-gray-900">{patientName}</h3>
                <p className="text-[12px] text-gray-400 font-semibold mt-0.5">ID: {patientId}</p>
              </div>
            </div>

            {/* Current Ward Indicator */}
            {isInpatient && (patientDetails?.ward || location.state?.currentWard) && (
              <div className="bg-amber-50 rounded-xl p-4 border border-amber-100 mb-4">
                <div className="flex items-center gap-2 mb-2">
                  <BedDouble size={14} className="text-amber-600" />
                  <span className="text-[11px] font-bold text-amber-700 uppercase tracking-wider">Current Location</span>
                </div>
                <p className="text-[13px] font-bold text-gray-800">
                  Ward: {patientDetails?.ward || location.state?.currentWard}
                </p>
                {patientDetails?.bed && (
                  <p className="text-[11.5px] text-gray-500 font-medium mt-1">
                    Room: {patientDetails.bed}
                  </p>
                )}
              </div>
            )}

            {/* Reason input box */}
            <div className="mt-4">
              <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-2">
                {isInpatient ? 'Reason for Move' : 'Reason for Admission'}
              </label>
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder={isInpatient ? "Enter reason for moving ward..." : "Enter reason for admission..."}
                className="w-full min-h-[100px] bg-gray-50 border border-gray-200 rounded-xl p-3 text-[13px] font-semibold text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A] focus:bg-white transition-all resize-none"
              />
            </div>
          </div>
        </div>

        {/* RIGHT: Ward Selection Form */}
        <div className="lg:col-span-8 flex flex-col gap-5">
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-100 min-h-[400px]">
            <div className="flex items-center justify-between mb-6 border-b border-gray-100 pb-4">
              <h4 className="text-[15px] font-bold text-gray-900 flex items-center gap-2">
                <BedDouble size={18} className="text-[#061E8A]" />
                Select Available Ward
              </h4>
              <select
                value={sortOption}
                onChange={(e) => setSortOption(e.target.value)}
                className="bg-gray-55 border border-gray-200 text-gray-700 text-[12px] font-semibold rounded-lg px-3 py-1.5 outline-none focus:ring-1 focus:ring-[#061E8A]"
              >
                <option value="name">Sort by Name</option>
                <option value="category">Sort by Category</option>
                <option value="floor">Sort by Floor</option>
              </select>
            </div>

            {loadingWards ? (
              <div className="flex items-center justify-center h-32">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-3 border-[#061E8A] border-t-transparent" />
              </div>
            ) : selectableWards.length === 0 ? (
              <div className="bg-orange-50 border border-orange-200 text-orange-700 p-4 rounded-xl text-sm font-medium text-center">
                No other wards available in the system.
              </div>
            ) : (
              <div className="flex flex-col gap-6">
                {/* SECTION 1: ICU & Critical Care Units */}
                {icuWards.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <h5 className="text-[11px] font-extrabold text-red-600 uppercase tracking-wider border-b border-red-50 pb-1.5">
                      ICU & Critical Care Units
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {icuWards.map((ward) => (
                        <div
                          key={ward.id}
                          onClick={() => setSelectedWard(ward.name)}
                          className={`cursor-pointer border-2 rounded-xl p-4 transition-all ${
                            selectedWard === ward.name
                              ? 'border-[#061E8A] bg-blue-50 shadow-sm'
                              : 'border-gray-200 hover:border-blue-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h5 className={`font-bold text-[14px] ${selectedWard === ward.name ? 'text-[#061E8A]' : 'text-gray-800'}`}>
                              {ward.name}
                            </h5>
                            {selectedWard === ward.name && <CheckCircle size={16} className="text-[#061E8A]" />}
                          </div>
                          <div className="flex flex-col gap-1 mt-3">
                            <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 w-fit">
                              {ward.departmentName || ward.department_name || 'Emergency Department'}
                            </span>
                            {ward.floor && (
                              <span className="text-[11px] font-medium text-gray-400">
                                Floor: {ward.floor}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* SECTION 2: General & Other Clinical Wards */}
                {otherWards.length > 0 && (
                  <div className="flex flex-col gap-3">
                    <h5 className="text-[11px] font-extrabold text-gray-400 uppercase tracking-wider border-b border-gray-50 pb-1.5">
                      General & Clinical Department Wards
                    </h5>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {otherWards.map((ward) => (
                        <div
                          key={ward.id}
                          onClick={() => setSelectedWard(ward.name)}
                          className={`cursor-pointer border-2 rounded-xl p-4 transition-all ${
                            selectedWard === ward.name
                              ? 'border-[#061E8A] bg-blue-50 shadow-sm'
                              : 'border-gray-200 hover:border-blue-200 hover:bg-gray-50'
                          }`}
                        >
                          <div className="flex justify-between items-start mb-2">
                            <h5 className={`font-bold text-[14px] ${selectedWard === ward.name ? 'text-[#061E8A]' : 'text-gray-800'}`}>
                              {ward.name}
                            </h5>
                            {selectedWard === ward.name && <CheckCircle size={16} className="text-[#061E8A]" />}
                          </div>
                          <div className="flex flex-col gap-1 mt-3">
                            <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded border border-gray-200 w-fit">
                              {ward.departmentName || ward.department_name || 'Clinical Department'}
                            </span>
                            {ward.floor && (
                              <span className="text-[11px] font-medium text-gray-400">
                                Floor: {ward.floor}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Footer actions */}
          <div className="flex justify-between items-center bg-white rounded-[1.5rem] p-5 shadow-sm border border-gray-100">
            <button
              onClick={() => navigate(fromPath, { state: location.state })}
              className="flex items-center gap-2 text-gray-500 hover:text-gray-700 font-bold text-[12px] transition-colors outline-none bg-transparent"
            >
              <ArrowLeft size={14} />
              Cancel
            </button>
            <button
              onClick={handleAdmit}
              disabled={submitting || !selectedWard}
              className="bg-[#061E8A] hover:opacity-90 text-white px-8 py-2.5 rounded-xl font-bold text-[13px] transition-all shadow-sm outline-none disabled:opacity-50 flex items-center gap-2"
            >
              {submitting ? (isInpatient ? 'Moving...' : 'Admitting...') : (isInpatient ? 'Move Patient' : 'Admit Patient')}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
