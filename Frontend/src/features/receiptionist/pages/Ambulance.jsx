import React, { useState, useEffect } from 'react';
import { Search, MapPin, AlertCircle, Clock, CheckCircle2, XCircle, MoreVertical, Send, Car, ChevronDown, Edit, Trash } from 'lucide-react';
import Swal from 'sweetalert2';

export default function Ambulance() {
  const [activeVehicles, setActiveVehicles] = useState(0);
  const [emergencyCalls, setEmergencyCalls] = useState(0);

  // New Booking State
  const [patientSearch, setPatientSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [patients, setPatients] = useState([]);
  const [showDropdown, setShowDropdown] = useState(false);
  
  const [emergencyLevel, setEmergencyLevel] = useState('');
  const [selectedVehicle, setSelectedVehicle] = useState('');
  const [selectedDriver, setSelectedDriver] = useState('');
  const [pickupPoint, setPickupPoint] = useState('');
  const [destination, setDestination] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingBookingId, setEditingBookingId] = useState(null);

  // Filter States
  const [showFilters, setShowFilters] = useState(false);
  const [filterDate, setFilterDate] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  // Admin Data State
  const [activeVehiclesList, setActiveVehiclesList] = useState([]);
  const [availableDriversList, setAvailableDriversList] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [isLoadingBookings, setIsLoadingBookings] = useState(true);

  // Auth helper
  const getAuthHeaders = () => {
    const token = localStorage.getItem('token') || 'mock-admin-token';
    return {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`
    };
  };

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    try {
      // 1. Fetch patients
      const pRes = await fetch("/api/patients/all", { headers: getAuthHeaders() });
      if (pRes.ok) {
        const pData = await pRes.json();
        setPatients(pData);
      }

      // 2. Fetch Active Vehicles
      try {
        const vRes = await fetch("/api/admin/ambulance/vehicles", { headers: getAuthHeaders() });
        if (vRes.ok) {
          const vData = await vRes.json();
          const active = vData.filter(v => v.status === 'Active');
          setActiveVehiclesList(active);
          setActiveVehicles(active.length);
        }
      } catch (e) {
        console.error("Could not fetch active vehicles", e);
      }

      // 3. Fetch Available Drivers (current time + 2 hours window)
      try {
        const now = new Date();
        const offset = now.getTimezoneOffset() * 60000;
        const localNow = new Date(now.getTime() - offset);
        
        const dateStr = localNow.toISOString().split('T')[0];
        const startTimeStr = localNow.toISOString().split('T')[1].substring(0, 8);
        
        const localEnd = new Date(localNow.getTime() + 2 * 60 * 60 * 1000); // 2 hours from now
        const endTimeStr = localEnd.toISOString().split('T')[1].substring(0, 8);

        const dRes = await fetch(`/api/admin/ambulance/drivers/available?date=${dateStr}&startTime=${startTimeStr}&endTime=${endTimeStr}`, { headers: getAuthHeaders() });
        if (dRes.ok) {
          const dData = await dRes.json();
          setAvailableDriversList(dData);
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
        const filtered = bData.filter(b => activeStatuses.includes(b.status));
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

  const handlePatientSearchChange = (e) => {
    const val = e.target.value;
    setPatientSearch(val);
    setSelectedPatient(null);
    if (val.trim()) {
      setShowDropdown(true);
    } else {
      setShowDropdown(false);
    }
  };

  const selectPatient = (p) => {
    setSelectedPatient(p);
    setPatientSearch(`${p.name} (${p.patientId || p.id})`);
    setShowDropdown(false);
  };

  const handleDispatch = async (e) => {
    e.preventDefault();
    if (!selectedPatient) {
      Swal.fire("Error", "Please select a registered patient.", "error");
      return;
    }
    if (!emergencyLevel || !selectedVehicle || !selectedDriver || !pickupPoint || !destination) {
      Swal.fire("Error", "All fields are required.", "error");
      return;
    }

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
      patientId: selectedPatient.patientId || String(selectedPatient.id),
      patientName: selectedPatient.name,
      emergencyLevel: emergencyLevel,
      ambulanceType: parsedVehicle.type,
      vehicleId: parsedVehicle.id,
      driverId: parsedDriver.id,
      pickupLocation: pickupPoint,
      destination: destination,
      contactNumber: selectedPatient.mobileNumber || selectedPatient.contactNumber || "N/A",
      requestedBy: "Receptionist"
    };

    if (editingBookingId) {
      try {
        const res = await fetch(`/api/admin/ambulance/bookings/${editingBookingId}`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify(payload)
        });
        
        // Re-assign in case vehicle/driver changed
        await fetch(`/api/admin/ambulance/bookings/${editingBookingId}/assign`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ vehicleId: parsedVehicle.id, driverId: parsedDriver.id })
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
        const createdBooking = await res.json();
        
        // Immediately assign to mark as Assigned
        await fetch(`/api/admin/ambulance/bookings/${createdBooking.id}/assign`, {
          method: "PUT",
          headers: getAuthHeaders(),
          body: JSON.stringify({ vehicleId: parsedVehicle.id, driverId: parsedDriver.id })
        });

        Swal.fire("Assigned!", "Ambulance has been successfully assigned.", "success");
        resetForm();
        // Refresh bookings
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
    setPatientSearch('');
    setSelectedPatient(null);
    setEmergencyLevel('');
    setSelectedVehicle('');
    setSelectedDriver('');
    setPickupPoint('');
    setDestination('');
    setEditingBookingId(null);
  };

  const handleEdit = (booking) => {
    setEditingBookingId(booking.id);
    const p = { name: booking.patientName, patientId: booking.patientId, contactNumber: booking.contactNumber };
    setSelectedPatient(p);
    setPatientSearch(`${p.name} (${p.patientId})`);
    setEmergencyLevel(booking.emergencyLevel);
    setPickupPoint(booking.pickupLocation);
    setDestination(booking.destination);
    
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
      return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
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

  const filteredPatients = patients.filter(p => {
    const query = patientSearch.toLowerCase();
    return (p.name && p.name.toLowerCase().includes(query)) || (p.patientId && String(p.patientId).toLowerCase().includes(query));
  }).slice(0, 5);

  const filteredBookings = bookings.filter(b => {
    // Treat Dispatched/On the Way/Arrived as Assigned for filter purposes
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
        {/* Left Column */}
        <div className="w-[400px] flex-shrink-0 flex flex-col gap-6">
          {/* New Dispatch Booking */}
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
              {/* Patient Search */}
              <div className="relative">
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Patient Search/ID</label>
                <div className="relative">
                  <input
                    type="text"
                    value={patientSearch}
                    onChange={handlePatientSearchChange}
                    onFocus={() => { if(patientSearch.trim()) setShowDropdown(true); }}
                    onBlur={() => setTimeout(() => setShowDropdown(false), 200)}
                    placeholder="Enter ID or search name..."
                    className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] px-3 text-[14px] outline-none focus:border-[#2563EB] focus:ring-1 focus:ring-[#2563EB] transition-all"
                  />
                  {showDropdown && filteredPatients.length > 0 && (
                    <div className="absolute z-10 w-full mt-1 bg-white border border-[#E2E8F0] rounded-lg shadow-lg overflow-hidden">
                      {filteredPatients.map((p, i) => (
                        <div
                          key={i}
                          onClick={() => selectPatient(p)}
                          className="px-4 py-2.5 hover:bg-[#F8FAFC] cursor-pointer border-b border-[#F1F5F9] last:border-0"
                        >
                          <div className="font-semibold text-[#0F172A] text-[13px]">{p.name}</div>
                          <div className="text-[#64748B] text-[11px] font-medium">{p.patientId || p.id}</div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Level & Vehicle */}
              <div className="flex gap-4">
                <div className="flex-1">
                  <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Emergency Level</label>
                  <div className="relative">
                    <select 
                      value={emergencyLevel}
                      onChange={e => setEmergencyLevel(e.target.value)}
                      className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[14px] text-[#334155] outline-none focus:border-[#2563EB] bg-white appearance-none"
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
                  <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Ambulance Vehicle</label>
                  <div className="relative">
                    <select
                      value={selectedVehicle}
                      onChange={e => setSelectedVehicle(e.target.value)}
                      className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[14px] text-[#334155] outline-none focus:border-[#2563EB] bg-white appearance-none"
                    >
                      <option value="" disabled>Select Vehicle...</option>
                      {activeVehiclesList.map((v, i) => (
                        <option key={i} value={JSON.stringify({ id: v.id, type: `${v.plateNumber} - ${v.vehicleType}` })}>
                          {v.plateNumber} - {v.vehicleType}
                        </option>
                      ))}
                    </select>
                    <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
                  </div>
                </div>
              </div>

              {/* Driver */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Ambulance Driver</label>
                <div className="relative">
                  <select
                    value={selectedDriver}
                    onChange={e => setSelectedDriver(e.target.value)}
                    className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-3 pr-10 text-[14px] text-[#334155] outline-none focus:border-[#2563EB] bg-white appearance-none"
                  >
                    <option value="" disabled>Select Available Driver...</option>
                    {availableDriversList.map((d, i) => (
                      <option key={i} value={JSON.stringify({ id: d.id, name: d.fullName })}>
                        {d.fullName} ({d.contactNumber})
                      </option>
                    ))}
                  </select>
                  <ChevronDown size={16} className="absolute right-3 top-1/2 -translate-y-1/2 text-[#94A3B8] pointer-events-none" />
                </div>
              </div>

              {/* Pickup Point */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Pickup Point</label>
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
                  />
                </div>
              </div>

              {/* Destination */}
              <div>
                <label className="block text-[12px] font-semibold text-[#1E293B] mb-1.5">Destination</label>
                <div className="relative">
                  <div className="absolute left-3 top-1/2 -translate-y-1/2">
                    <MapPin size={16} className="text-[#94A3B8]" />
                  </div>
                  <input
                    type="text"
                    value={destination}
                    onChange={e => setDestination(e.target.value)}
                    placeholder="Hospital wing or drop-off address..."
                    className="w-full h-[42px] border border-[#CBD5E1] rounded-[8px] pl-9 pr-3 text-[14px] outline-none focus:border-[#2563EB] transition-all"
                  />
                </div>
              </div>

              {/* Button */}
              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full h-[46px] bg-[#C53030] hover:bg-[#9B2C2C] disabled:bg-[#FC8181] text-white rounded-[8px] font-semibold text-[15px] flex items-center justify-center gap-2 transition-colors mt-2"
              >
                <Send size={16} />
                <span>{editingBookingId ? "Update Booking" : "Confirm & Dispatch"}</span>
              </button>
            </form>
          </div>
        </div>

        {/* Right Column */}
        <div className="flex-1 flex flex-col gap-6">
          {/* Active & Historical Bookings */}
          <div className="bg-white rounded-[12px] border border-[#E2E8F0] shadow-sm flex flex-col h-full overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-[#E2E8F0]">
              <h2 className="text-[18px] font-bold text-[#0F172A]">Active & Historical Bookings</h2>
              <div className="flex items-center gap-3">
                <button onClick={() => setShowFilters(!showFilters)} className={`px-4 py-2 border text-[13px] font-semibold rounded-md transition-colors ${showFilters ? 'bg-gray-100 border-gray-300 text-gray-700' : 'border-[#CBD5E1] text-[#334155] hover:bg-gray-50'}`}>Filters</button>
              </div>
            </div>

            {showFilters && (
              <div className="p-4 bg-[#F8FAFC] border-b border-[#E2E8F0] flex gap-4">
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
                  <button onClick={() => { setFilterDate(''); setFilterStatus(''); }} className="h-[38px] px-4 text-[13px] font-semibold text-[#64748B] hover:text-[#0F172A] transition-colors">Clear</button>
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
                    <th className="py-3 px-6 text-[12px] font-bold text-[#475569] uppercase tracking-wider">Date & Time</th>
                  </tr>
                </thead>
                <tbody>
                  {isLoadingBookings ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-[#64748B] text-[14px]">Loading bookings...</td>
                    </tr>
                  ) : filteredBookings.length === 0 ? (
                    <tr>
                      <td colSpan="5" className="py-8 text-center text-[#64748B] text-[14px]">No bookings found.</td>
                    </tr>
                  ) : (
                    filteredBookings.map((booking, idx) => (
                      <tr key={booking.id || idx} className="border-b border-[#E2E8F0] hover:bg-[#F8FAFC] transition-colors">
                        <td className="py-4 px-6 text-[14px] font-bold text-[#2563EB]">
                          #{booking.requestedBy === 'Receptionist' ? `AMB${booking.id}` : (booking.bookingId || "AMB-XXXX")}
                        </td>
                        <td className="py-4 px-6">
                          <div className="text-[14px] font-bold text-[#1E293B]">{booking.patientName}</div>
                          <div className="text-[12px] text-[#94A3B8] font-medium mt-0.5">ID: {booking.patientId || "—"}</div>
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

            {/* Pagination Mock */}
            <div className="p-4 border-t border-[#E2E8F0] bg-[#F8FAFC] flex justify-between items-center text-[13px] text-[#64748B]">
              <span>Showing 1-{Math.min(10, filteredBookings.length)} of {filteredBookings.length} entries</span>
              <div className="flex gap-1">
                <button className="w-7 h-7 flex items-center justify-center border border-[#E2E8F0] rounded bg-white hover:bg-gray-50 text-gray-500 font-bold">&lt;</button>
                <button className="w-7 h-7 flex items-center justify-center border border-[#E2E8F0] rounded bg-white hover:bg-gray-50 text-gray-500 font-bold">&gt;</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
