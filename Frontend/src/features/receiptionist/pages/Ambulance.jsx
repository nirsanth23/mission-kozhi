import React, { useState, useEffect } from 'react';
import { Search, MapPin, AlertCircle, Clock, CheckCircle2, XCircle, MoreVertical, Send, Car, ChevronDown, Edit, Trash, Filter } from 'lucide-react';
import Swal from '../../../utils/customSwal.js';
import { getAuthHeaders as getRecAuthHeaders } from '../services/receptionistService';
import Pagination from '../../../utils/pagination.jsx';

export default function Ambulance() {
  const [activeVehicles, setActiveVehicles] = useState(0);
  const [emergencyCalls, setEmergencyCalls] = useState(0);

  const DEFAULT_HOSPITAL_ADDRESS = "No. 42, Park Road, Colombo 05, Sri Lanka";

  // New Booking State
  const [patientName, setPatientName] = useState('');
  const [emergencyLevel, setEmergencyLevel] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedDriver, setSelectedDriver] = useState('');
  const [pickupPoint, setPickupPoint] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [destination, setDestination] = useState(DEFAULT_HOSPITAL_ADDRESS);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState(null);

  // Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [rowsPerPage, setRowsPerPage] = useState(10);

  // Admin Data State
  const [activeVehiclesList, setActiveVehiclesList] = useState([]);
  const [availableDriversList, setAvailableDriversList] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);

  useEffect(() => {
    setCurrentPage(1);
  }, [filterDate, filterStatus]);

  // Auth helper
  const getAuthHeaders = () => {
    return {
      'Content-Type': 'application/json',
      ...getRecAuthHeaders()
    };
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // 1. Fetch Active Vehicles (Exclude Inactive / Maintenance)
      try {
        const vRes = await fetch("/api/admin/ambulance/vehicles", { headers: getAuthHeaders() });
        if (vRes.ok) {
          const vData = await vRes.json();
          const active = (Array.isArray(vData) ? vData : []).filter(v => 
            (v.status || '').toUpperCase() === 'ACTIVE'
          );
          setActiveVehiclesList(active);
          setActiveVehicles(active.length);
        }
      } catch (e) {
        console.error("Could not fetch active vehicles", e);
      }

      // 2. Fetch Available Drivers (current shift window)
      try {
        const now = new Date();
        const offset = now.getTimezoneOffset() * 60000;
        const localNow = new Date(now.getTime() - offset);
        
        const dateStr = localNow.toISOString().split('T')[0];
        const startTimeStr = localNow.toISOString().split('T')[1].substring(0, 8);
        
        const localEnd = new Date(localNow.getTime() + 2 * 60 * 60 * 1000); // 2 hours window
        const endTimeStr = localEnd.toISOString().split('T')[1].substring(0, 8);

        const dRes = await fetch(`/api/admin/ambulance/drivers/available?date=${dateStr}&startTime=${startTimeStr}&endTime=${endTimeStr}`, { headers: getAuthHeaders() });
        if (dRes.ok) {
          const dData = await dRes.json();
          setAvailableDriversList(Array.isArray(dData) ? dData : []);
        }
      } catch (e) {
        console.error("Could not fetch available drivers", e);
      }

      fetchBookings();
    } catch (err) {
      console.error(err);
      setIsLoadingBookings(false);
    }
  };

  const fetchBookings = async () => {
    setIsLoadingBookings(true);
    try {
      const bRes = await fetch("/api/admin/ambulance/bookings", { headers: getAuthHeaders() });
      if (bRes.ok) {
        const bData = await bRes.json();
        const activeStatuses = ['Requested', 'Assigned', 'Dispatched', 'On the Way', 'Arrived', 'Completed'];
        const filtered = (Array.isArray(bData) ? bData : []).filter(b => activeStatuses.includes(b.status));
        setBookings(filtered);
        
        const inTransitCount = filtered.filter(b => ['Assigned', 'Dispatched', 'On the Way', 'Arrived'].includes(b.status)).length;
        setEmergencyCalls(inTransitCount);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingBookings(false);
    }
  };

  const handleDispatch = async (e) => {
    e.preventDefault();

    if (!patientName.trim()) {
      Swal.fire("Validation Error", "Please enter the patient name.", "warning");
      return;
    }
    if (!emergencyLevel) {
      Swal.fire("Validation Error", "Please select emergency level.", "warning");
      return;
    }
    if (!selectedVehicle) {
      Swal.fire("Validation Error", "Please select an ambulance vehicle.", "warning");
      return;
    }
    if (!selectedDriver) {
      Swal.fire("Validation Error", "Please select an available ambulance driver.", "warning");
      return;
    }
    if (!pickupPoint.trim()) {
      Swal.fire("Validation Error", "Please enter pickup point.", "warning");
      return;
    }
    if (!contactNumber || contactNumber.length !== 9) {
      Swal.fire("Validation Error", "Please enter a valid 9-digit contact number.", "warning");
      return;
    }
    const finalDestination = destination.trim() || "No. 42, Park Road, Colombo 05, Sri Lanka";

    setIsSubmitting(true);
    let parsedDriver = {};
    try {
      parsedDriver = JSON.parse(selectedDriver);
    } catch(e) {}

    let parsedVehicle = {};
    try {
      parsedVehicle = JSON.parse(selectedVehicle);
    } catch(e) {}

    const payload = {
      patientName: patientName.trim(),
      emergencyLevel: emergencyLevel,
      ambulanceType: parsedVehicle.type || "Basic Life Support (BLS)",
      pickupLocation: pickupPoint.trim(),
      destination: finalDestination,
      contactNumber: "+94" + contactNumber,
      requestedBy: "Receptionist",
      vehicleId: parsedVehicle.id,
      driverId: parsedDriver.id
    };

    if (editingBookingId) {
      try {
        const res = await fetch(`/api/admin/ambulance/bookings/${editingBookingId}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        
        if (res.ok) {
          Swal.fire("Updated!", "Ambulance booking has been successfully updated.", "success");
          resetForm();
          fetchBookings();
        } else {
          Swal.fire("Error", "Failed to update ambulance booking.", "error");
        }
      } catch (err) {
        console.error(err);
        Swal.fire("Error", "Network error.", "error");
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    try {
      const res = await fetch("/api/admin/ambulance/bookings", {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
        if (res.ok) {
        Swal.fire("Requested!", "Ambulance dispatch booking has been successfully created and sent to admin.", "success");
        resetForm();
        fetchBookings();
      } else {
        Swal.fire("Error", "Failed to dispatch ambulance.", "error");
      }
    } catch (err) {
      console.error(err);
      Swal.fire("Error", "Network error.", "error");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setPatientName('');
    setEmergencyLevel('');
    setSelectedVehicle('');
    setSelectedDriver('');
    setPickupPoint('');
    setContactNumber('');
    setDestination(DEFAULT_HOSPITAL_ADDRESS);
    setEditingBookingId(null);
  };

  const handleEdit = (booking) => {
    setEditingBookingId(booking.id);
    setPatientName(booking.patientName || '');
    setEmergencyLevel(booking.emergencyLevel || '');
    setPickupPoint(booking.pickupLocation || '');
    if (booking.contactNumber) {
      setContactNumber(booking.contactNumber.replace("+94", ""));
    }
    setDestination(booking.destination || '');
    
    // Attempt to pre-select vehicle
    const vehicleStr = JSON.stringify({ id: booking.vehicleId, type: booking.ambulanceType });
    setSelectedVehicle(vehicleStr);

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (id) => {
    const confirm = await Swal.fire({
      title: "Delete Booking?",
      text: "Are you sure you want to delete this booking?",
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Yes, delete it",
      confirmButtonColor: "#EF4444"
    });
    if (confirm.isConfirmed) {
      try {
        const res = await fetch(`/api/admin/ambulance/bookings/${id}`, {
          method: "DELETE",
          headers: getAuthHeaders()
        });
        if (res.ok) {
          Swal.fire("Deleted!", "Booking has been deleted.", "success");
          fetchBookings();
        } else {
          Swal.fire("Error", "Failed to delete booking.", "error");
        }
      } catch (err) {
        Swal.fire("Error", "Network error.", "error");
      }
    }
  };

  const formatTime = (isoString) => {
    if (!isoString) return "—";
    try {
      const d = new Date(isoString);
      return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: true });
    } catch {
      return "—";
    }
  };

  const formatDate = (isoString) => {
    if (!isoString) return "—";
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString("en-GB", { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return "—";
    }
  };

  const getStatusBadge = (status) => {
    const s = String(status).toLowerCase();
    if (s.includes("transit") || s.includes("way") || s.includes("dispatched") || s.includes("arrived") || s.includes("assigned")) {
      return <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#3B82F6]"></div><span className="text-[#334155] text-[13px] font-medium">In Transit</span></span>;
    }
    if (s === "completed") {
      return <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#10B981]"></div><span className="text-[#334155] text-[13px] font-medium">Completed</span></span>;
    }
    if (s === "requested") {
      return <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#F59E0B]"></div><span className="text-[#334155] text-[13px] font-medium">Requested</span></span>;
    }
    if (s === "cancelled") {
      return <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-[#EF4444]"></div><span className="text-[#334155] text-[13px] font-medium">Cancelled</span></span>;
    }
    return <span className="flex items-center gap-1.5"><div className="w-2 h-2 rounded-full bg-gray-400"></div><span className="text-[#334155] text-[13px] font-medium">{status}</span></span>;
  };

  const getTypeBadge = (level) => {
    const l = String(level).toLowerCase();
    if (l.includes("critical") || l.includes("level 1")) {
      return <span className="px-2 py-0.5 rounded-[4px] bg-[#FEE2E2] text-[#DC2626] text-[10px] font-bold tracking-wider uppercase">EMERGENCY</span>;
    }
    if (l.includes("urgent") || l.includes("level 2")) {
      return <span className="px-2 py-0.5 rounded-[4px] bg-[#FEF3C7] text-[#D97706] text-[10px] font-bold tracking-wider uppercase">URGENT</span>;
    }
    return <span className="px-2 py-0.5 rounded-[4px] bg-[#F1F5F9] text-[#64748B] text-[10px] font-bold tracking-wider uppercase">ROUTINE</span>;
  };

  const filteredBookings = bookings.filter(b => {
    let effectiveStatus = b.status;
    if (['Dispatched', 'On the Way', 'Arrived'].includes(b.status)) {
      effectiveStatus = 'Assigned';
    }

    if (filterStatus && effectiveStatus !== filterStatus) return false;
    if (filterDate) {
      const bDate = new Date(b.bookingTime).toISOString().split('T')[0];
      if (bDate !== filterDate) return false;
    }
    return true;
  });

  const totalBookingPages = Math.ceil(filteredBookings.length / rowsPerPage) || 1;
  const paginatedBookings = filteredBookings.slice(
    (currentPage - 1) * rowsPerPage,
    currentPage * rowsPerPage
  );

  const isFormIncomplete = !patientName.trim() || !emergencyLevel || !selectedVehicle || !selectedDriver || !pickupPoint.trim() || !destination.trim();

  return (
    <div className="min-h-screen bg-[#F8FAFC] p-8 font-['Inter',sans-serif]">
      {/* Header */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <h1 className="text-[28px] font-bold text-[#061E8A] leading-tight mb-1">Ambulance Dispatch</h1>
          <p className="text-[#64748B] text-[14px]">Real-time emergency response and fleet management</p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 bg-[#ECFDF5] border border-[#D1FAE5] px-4 py-2 rounded-lg shadow-sm">
            <div className="w-2.5 h-2.5 rounded-full bg-[#10B981] shadow-[0_0_8px_rgba(16,185,129,0.6)]"></div>
            <span className="text-[#064E3B] text-[13px] font-semibold">{activeVehicles} Active Vehicles</span>
          </div>
          <div className="flex items-center gap-2 bg-[#FEF2F2] border border-[#FEE2E2] px-4 py-2 rounded-lg shadow-sm">
            <div className="w-2.5 h-2.5 rounded-full bg-[#EF4444] shadow-[0_0_8px_rgba(239,68,68,0.6)]"></div>
            <span className="text-[#7F1D1D] text-[13px] font-semibold">{emergencyCalls} Emergency Calls</span>
          </div>
        </div>
      </div>

      <div className="flex gap-6">
        {/* Left Column: Booking Form */}
        <div className="w-[400px] flex-shrink-0 flex flex-col gap-6">
          <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm p-6 relative">
            {editingBookingId && (
              <div className="absolute top-0 right-0 bg-[#EFF6FF] text-[#2563EB] px-3 py-1 rounded-bl-[12px] rounded-tr-[12px] text-[12px] font-bold cursor-pointer hover:bg-[#DBEAFE] transition-colors flex items-center gap-1" onClick={resetForm}>
                <XCircle size={14} /> Cancel Edit
              </div>
            )}
            <div className="flex items-center gap-2 mb-6">
              <div className="w-8 h-8 rounded-full bg-[#EFF6FF] flex items-center justify-center">
                <Car size={16} className="text-[#2563EB]" strokeWidth={2.5} />
              </div>
              <h2 className="text-[18px] font-bold text-[#0F172A]">{editingBookingId ? "Edit Dispatch Booking" : "New Dispatch Booking"}</h2>
            </div>

            <form onSubmit={handleDispatch} className="flex flex-col gap-5">
              {/* Patient Name Text Input */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                  Patient Name <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={patientName}
                  onChange={e => setPatientName(e.target.value.replace(/[0-9]/g, ""))}
                  placeholder="Enter patient name..."
                  className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] px-3 text-[14px] outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
                  required
                />
              </div>

              {/* Level & Vehicle */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                    Emergency Level <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select 
                      value={emergencyLevel}
                      onChange={e => setEmergencyLevel(e.target.value)}
                      className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[14px] text-[#334155] outline-none focus:border-[#2563EB] bg-white appearance-none"
                      required
                    >
                      <option value="" disabled>Select Level...</option>
                      <option value="Level 1 (Critical)">Level 1 (Critical)</option>
                      <option value="Level 2 (Urgent)">Level 2 (Urgent)</option>
                      <option value="Level 3 (Routine)">Level 3 (Routine)</option>
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
                  </div>
                </div>
                <div className="flex-1">
                  <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                    Ambulance Vehicle <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <select
                      value={selectedVehicle}
                      onChange={e => setSelectedVehicle(e.target.value)}
                      className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[14px] text-[#334155] outline-none focus:border-[#2563EB] bg-white appearance-none"
                      required
                    >
                      <option value="" disabled>Select Vehicle...</option>
                      {activeVehiclesList.length === 0 ? (
                        <option value="" disabled>No active vehicles available</option>
                      ) : (
                        activeVehiclesList.map((v, i) => (
                          <option key={i} value={JSON.stringify({ id: v.id, type: `${v.plateNumber} - ${v.vehicleType}` })}>
                            {v.plateNumber} - {v.vehicleType}
                          </option>
                        ))
                      )}
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Driver (Only Active on Shift Today) */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                  Ambulance Driver <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <select
                    value={selectedDriver}
                    onChange={e => setSelectedDriver(e.target.value)}
                    className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[14px] text-[#334155] outline-none focus:border-[#2563EB] bg-white appearance-none"
                    required
                  >
                    <option value="" disabled>
                      {availableDriversList.length === 0 ? "No Driver Currently On Active Shift" : "Select Available Driver..."}
                    </option>
                    {availableDriversList.map((d, i) => (
                      <option key={i} value={JSON.stringify({ id: d.id, name: d.fullName })}>
                        {d.fullName} ({d.contactNumber || 'Driver'})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
                </div>
              </div>

              {/* Pickup Point */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                  Pickup Point <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <MapPin size={16} className="text-[#94A3B8]" />
                  </div>
                  <input
                    type="text"
                    value={pickupPoint}
                    onChange={e => setPickupPoint(e.target.value)}
                    placeholder="Current location or address..."
                    className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-9 pr-3 text-[14px] outline-none focus:border-[#2563EB] transition-all"
                    required
                  />
                </div>
              </div>

              {/* Contact Number */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                  Contact Number <span className="text-rose-500">*</span>
                </label>
                <div className="flex gap-2">
                  <div className="h-[42px] px-3 bg-slate-50 border border-[#CBD5E1] rounded-[8px] flex items-center text-[14px] text-slate-500 font-semibold select-none">
                    +94
                  </div>
                  <input
                    type="text"
                    required
                    maxLength={9}
                    value={contactNumber}
                    onChange={(e) => {
                      const val = e.target.value.replace(/\D/g, "");
                      if (val.length <= 9) {
                        setContactNumber(val);
                      }
                    }}
                    className="flex-1 h-[42px] border border-[#CBD5E1] rounded-[8px] px-3 text-[14px] outline-none focus:border-[#2563EB] transition-all"
                    placeholder="e.g. 771234567"
                  />
                </div>
              </div>

              {/* Destination */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">
                  Destination <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <MapPin size={16} className="text-[#94A3B8]" />
                  </div>
                  <input
                    type="text"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                    placeholder="No. 42, Park Road, Colombo 05, Sri Lanka"
                    className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-9 pr-3 text-[14px] outline-none focus:border-[#2563EB] transition-all placeholder:text-slate-400"
                  />
                </div>
              </div>

              {/* Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[46px] bg-[#C53030] hover:bg-[#9B2C2C] active:bg-[#822727] text-white rounded-[8px] font-semibold text-[15px] flex items-center justify-center gap-2 transition-all mt-2 shadow-sm cursor-pointer"
              >
                <Send size={16} />
                <span>{editingBookingId ? "Update Booking" : "Confirm & Dispatch"}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column: Bookings Table */}
        <div className="flex-1 flex flex-col gap-6">
          <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm flex flex-col h-full overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-[#E2E8F0]">
              <h2 className="text-[18px] font-bold text-[#0F172A]">Active &amp; Historical Bookings</h2>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setShowFilters(!showFilters)}
                  className={`flex items-center gap-2 px-3.5 py-1.5 border rounded-lg text-xs font-semibold transition-all shadow-2xs cursor-pointer ${
                    showFilters || filterDate || filterStatus
                      ? "bg-[#061E8A]/10 border-[#061E8A]/30 text-[#061E8A]"
                      : "border-slate-200 text-slate-700 bg-white hover:bg-slate-50"
                  }`}
                >
                  <Filter size={14} className={showFilters || filterDate || filterStatus ? "text-[#061E8A]" : "text-slate-500"} />
                  <span>Filters</span>
                  {(filterDate || filterStatus) && (
                    <span className="w-2 h-2 rounded-full bg-[#061E8A]"></span>
                  )}
                </button>
              </div>
            </div>

            {showFilters && (
              <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex gap-4 animate-in fade-in duration-150">
                <div className="flex-1">
                  <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Date</label>
                  <input type="date" value={filterDate} onChange={e => setFilterDate(e.target.value)} className="w-full h-[38px] border border-[#CBD5E1] rounded-[8px] px-3 text-[13px] outline-none focus:border-[#2563EB]" />
                </div>
                <div className="flex-1">
                  <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Status</label>
                  <div className="relative">
                    <select value={filterStatus} onChange={e => setFilterStatus(e.target.value)} className="w-full h-[38px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[13px] outline-none focus:border-[#2563EB] bg-white appearance-none">
                      <option value="">All Statuses</option>
                      <option value="Requested">Requested</option>
                      <option value="Assigned">Assigned / In Transit</option>
                      <option value="Completed">Completed</option>
                      <option value="Cancelled">Cancelled</option>
                    </select>
                    <ChevronDown size={14} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
                  </div>
                </div>
                <div className="flex items-end">
                  <button onClick={() => { setFilterDate(''); setFilterStatus(''); }} className="h-[38px] px-4 text-[13px] font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors cursor-pointer">Clear</button>
                </div>
              </div>
            )}

            <div className="flex-1 overflow-auto">
              <table className="w-full text-left border-collapse">
                <thead className="bg-[#F8FAFC] border-b border-[#E2E8F0] sticky top-0 z-10">
                  <tr>
                    <th className="py-3 px-6 text-[12px] font-bold text-[#475569] uppercase tracking-wider">Booking ID</th>
                    <th className="py-3 px-6 text-[12px] font-bold text-[#475569] uppercase tracking-wider">Patient Name</th>
                    <th className="py-3 px-6 text-[12px] font-bold text-[#475569] uppercase tracking-wider">Type</th>
                    <th className="py-3 px-6 text-[12px] font-bold text-[#475569] uppercase tracking-wider">Status</th>
                    <th className="py-3 px-6 text-[12px] font-bold text-[#475569] uppercase tracking-wider">Date &amp; Time</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingBookings ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-[#64748B] text-[14px]">Loading bookings...</td>
                    </tr>
                  ) : paginatedBookings.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-[#64748B] text-[14px]">No bookings found.</td>
                    </tr>
                  ) : (
                    paginatedBookings.map((booking, idx) => (
                      <tr key={booking.id || idx} className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-4 px-6 text-[14px] font-bold text-[#2563EB]">
                          {booking.bookingId || (`AMB${booking.id}`)}
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-[14px] font-bold text-[#1E293B]">{booking.patientName}</div>
                        </td>
                        <td className="py-4 px-6">
                          {getTypeBadge(booking.emergencyLevel)}
                        </td>
                        <td className="py-4 px-6">
                          {getStatusBadge(booking.status)}
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-[14px] font-bold text-[#1E293B]">{formatDate(booking.bookingTime)}</div>
                          <div className="text-[12px] text-[#94A3B8] font-medium mt-0.5">{formatTime(booking.bookingTime)}</div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination footer */}
            <Pagination
              currentPage={currentPage}
              totalPages={totalBookingPages}
              totalItems={filteredBookings.length}
              rowsPerPage={rowsPerPage}
              onPageChange={(p) => setCurrentPage(p)}
              onRowsPerPageChange={(size) => { setRowsPerPage(size); setCurrentPage(1); }}
              rowsPerPageOptions={[5, 10, 20, 50]}
              itemLabel="BOOKINGS"
              className="border-t border-[#E2E8F0] rounded-b-2xl"
            />
          </div>
        </div>
      </div>
    </div>
  );
}
