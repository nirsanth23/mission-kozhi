import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Send, 
  FileText, 
  Thermometer, 
  Heart, 
  ArrowRight, 
  Activity, 
  Droplet,
  Download
} from 'lucide-react';
import Swal from 'sweetalert2';
import bloodLabImg from '../../../assets/blood_lab.png';
import { getAllBloodRequests, createBloodRequest, updateBloodRequestStatus } from '../../../services/adminService';

const BloodBank = () => {
  // Live Blood Stock Inventory State
  const [inventory, setInventory] = useState({
    'A+': 12,
    'O+': 28,
    'B-': 2,   // Low stock
    'AB+': 15,
    'A-': 8,
    'O-': 5,   // Low stock
    'B+': 19,
    'AB-': 4   // Low stock
  });

  // Pending Transfusion Requests List State
  const [requests, setRequests] = useState([]);
  const [loadingRequests, setLoadingRequests] = useState(true);

  // Helper to map backend requests to frontend display format
  const mapBackendRequestToFrontend = (req) => {
    const initials = req.patientName
      ? req.patientName.split(' ').map(w => w[0]).join('').toUpperCase().substring(0, 2)
      : 'PT';
      
    let avatarBg = 'bg-[#EFF6FF] text-[#061E8A]';
    if (req.bloodGroup && req.bloodGroup.includes('-')) {
      avatarBg = 'bg-gray-100 text-gray-700';
    }

    let urgencyClass = 'bg-[#EFF6FF] text-[#3182CE] border-[#BEE3F8]'; // Scheduled
    if (req.urgency === 'Emergency') {
      urgencyClass = 'bg-[#FFF5F5] text-[#E53E3E] border-[#FED7D7]';
    } else if (req.urgency === 'Urgent') {
      urgencyClass = 'bg-[#FFFAF0] text-[#DD6B20] border-[#FEEBC8]';
    }

    let statusDot = 'bg-gray-400';
    let statusClass = 'text-gray-500';
    if (req.status === 'Processing') {
      statusDot = 'bg-blue-500';
      statusClass = 'text-blue-600';
    } else if (req.status === 'Approved' || req.status === 'Issued') {
      statusDot = 'bg-green-500';
      statusClass = 'text-green-600';
    } else if (req.status === 'Pending') {
      statusDot = 'bg-amber-500';
      statusClass = 'text-amber-600';
    } else if (req.status === 'Awaiting Lab') {
      statusDot = 'bg-amber-500';
      statusClass = 'text-amber-600';
    }

    return {
      dbId: req.id, // Database primary key
      id: req.requestId,
      patientName: req.patientName,
      initials: initials,
      avatarBg: avatarBg,
      group: req.bloodGroup,
      units: req.quantity,
      urgency: req.urgency,
      urgencyClass: urgencyClass,
      status: req.status,
      statusDot: statusDot,
      statusClass: statusClass
    };
  };

  const fetchRequests = async () => {
    try {
      setLoadingRequests(true);
      const data = await getAllBloodRequests();
      setRequests(data.map(mapBackendRequestToFrontend));
    } catch (err) {
      console.error('Error fetching blood requests:', err);
    } finally {
      setLoadingRequests(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  // Form State
  const [formPatientName, setFormPatientName] = useState('');
  const [formBloodGroup, setFormBloodGroup] = useState('A+');
  const [formQuantity, setFormQuantity] = useState('1');

  // Request Submission Handler
  const handleSubmitRequest = async (e) => {
    e.preventDefault();

    if (!formPatientName.trim()) {
      Swal.fire({
        title: 'Missing Details',
        text: 'Please input a Patient Name or ID to submit a request.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    const qty = parseInt(formQuantity);
    if (isNaN(qty) || qty <= 0) {
      Swal.fire({
        title: 'Invalid Quantity',
        text: 'Please enter a valid number of units.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    const urgency = qty >= 3 ? 'Emergency' : 'Urgent';

    try {
      // Create request on the backend
      await createBloodRequest({
        patientName: formPatientName,
        bloodGroup: formBloodGroup,
        quantity: qty,
        urgency: urgency,
        status: 'Processing'
      });

      // Toast Notification
      Swal.fire({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        icon: 'success',
        title: `Critical Request Submitted`
      });

      // Reset Form
      setFormPatientName('');
      setFormBloodGroup('A+');
      setFormQuantity('1');

      // Refresh list
      fetchRequests();
    } catch (err) {
      console.error('Error creating request:', err);
      Swal.fire('Error', 'Failed to submit request.', 'error');
    }
  };

  // Approval Handler
  const handleApprove = (reqId) => {
    const req = requests.find(r => r.id === reqId);
    if (!req) return;

    const group = req.group;
    const currentStock = inventory[group];

    if (currentStock < req.units) {
      Swal.fire({
        title: 'Insufficient Stock',
        text: `Only ${currentStock} units of ${group} are available. Cannot fulfill this transfusion request of ${req.units} units.`,
        icon: 'error',
        confirmButtonColor: '#BA1A1A'
      });
      return;
    }

    Swal.fire({
      title: 'Approve Request?',
      text: `Authorize transfusion of ${req.units} units of ${group} for ${req.patientName}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      cancelButtonColor: '#718096',
      confirmButtonText: 'Yes, Approve'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          // Update status in backend to 'Issued' (which means it's finalized/distributed)
          await updateBloodRequestStatus(req.dbId, 'Issued');

          // Subtract from stock
          setInventory(prev => ({
            ...prev,
            [group]: prev[group] - req.units
          }));

          Swal.fire({
            title: 'Transfusion Approved',
            text: `Request ${req.id} is approved. Stock inventory updated.`,
            icon: 'success',
            confirmButtonColor: '#061E8A'
          });

          // Refresh list from backend
          fetchRequests();
        } catch (err) {
          console.error('Error approving request:', err);
          Swal.fire('Error', 'Failed to approve request.', 'error');
        }
      }
    });
  };

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      
      {/* HEADER SECTION */}
      <div>
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Blood Bank</h1>
      </div>

      {/* TOP ROW: INVENTORY & REQUEST PANEL */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* LEFT COLUMN: LIVE BLOOD INVENTORY (2/3 width) */}
        <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-gray-200 shadow-sm flex flex-col justify-between min-h-[380px]">
          
          {/* Section Header */}
          <div className="flex justify-between items-center mb-6">
            <div className="flex items-center gap-2.5">
              <span className="text-[#BA1A1A] shrink-0">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5">
                  <path d="M12 2C12 2 5 9 5 14C5 17.866 8.13401 21 12 21C15.866 21 19 17.866 19 14C19 9 12 2 12 2Z" fill="currentColor" />
                </svg>
              </span>
              <h2 className="text-base font-bold text-gray-900 tracking-tight">Live Blood Inventory</h2>
            </div>
            <span className="bg-gray-50 border border-gray-200 text-[10.5px] text-gray-400 font-bold px-3 py-1 rounded-full uppercase tracking-wider">
              Last Updated: Just now
            </span>
          </div>

          {/* Blood Type Stock Cards Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 flex-1">
            {Object.entries(inventory).map(([group, units]) => {
              const isLow = units < 6;
              return (
                <div 
                  key={group} 
                  className={`rounded-xl p-4 border flex flex-col justify-between transition-all duration-300 ${
                    isLow 
                      ? 'bg-[#FFF5F5] border-[#FCA5A5] border-dashed shadow-xs' 
                      : 'bg-[#F8FAFC] border-gray-150 hover:shadow-xs'
                  }`}
                >
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-black text-[#BA1A1A]">{group}</span>
                    <span className={`text-[12.5px] font-bold ${isLow ? 'text-[#BA1A1A]' : 'text-gray-800'}`}>
                      {String(units).padStart(2, '0')} Units
                    </span>
                  </div>
                  
                  {/* Progress bar */}
                  <div className="w-full bg-gray-200/80 h-1.5 rounded-full overflow-hidden mt-4">
                    <div 
                      className={`h-full rounded-full transition-all duration-500 ${
                        isLow ? 'bg-[#BA1A1A]' : 'bg-[#061E8A]'
                      }`} 
                      style={{ width: `${Math.min(100, (units / 30) * 100)}%` }} 
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: REQUEST BLOOD UNITS (1/3 width) */}
        <div className="lg:col-span-1 bg-[#061E8A] text-white rounded-2xl p-6 shadow-md relative overflow-hidden flex flex-col justify-between min-h-[380px]">
          {/* Subtle circle overlay decoration */}
          <div className="absolute -bottom-16 -right-16 w-40 h-40 bg-white/5 rounded-full pointer-events-none" />

          {/* Form Header */}
          <div className="relative z-10 flex justify-between items-start">
            <div>
              <h2 className="text-base font-extrabold text-white tracking-tight">Request Blood Units</h2>
              <p className="text-[11.5px] text-white/60 font-medium leading-relaxed max-w-[200px] mt-1">
                Critical request system for emergency situations.
              </p>
            </div>
            
            {/* Plus Icon Container */}
            <div className="w-11 h-11 bg-white/10 border border-white/20 rounded-xl flex items-center justify-center shrink-0">
              <Plus size={20} className="text-white" />
            </div>
          </div>

          {/* Form Fields */}
          <form onSubmit={handleSubmitRequest} className="relative z-10 flex flex-col gap-3.5 mt-5">
            <div>
              <label className="text-[9px] uppercase font-bold tracking-widest text-white/50 block mb-1.5">
                Patient Name / ID
              </label>
              <input 
                type="text" 
                placeholder="e.g. John Doe - #9921" 
                value={formPatientName}
                onChange={(e) => setFormPatientName(e.target.value)}
                className="w-full h-[40px] rounded-xl bg-white/10 border border-white/15 px-3.5 text-[13px] text-white placeholder-white/35 outline-none focus:ring-1 focus:ring-white/40 focus:border-white/40 transition-all font-medium"
              />
            </div>

            <div className="grid grid-cols-2 gap-3.5">
              <div>
                <label className="text-[9px] uppercase font-bold tracking-widest text-white/50 block mb-1.5">
                  Blood Group
                </label>
                <select 
                  value={formBloodGroup}
                  onChange={(e) => setFormBloodGroup(e.target.value)}
                  className="w-full h-[40px] rounded-xl bg-white/10 border border-white/15 px-3 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/40 cursor-pointer font-semibold"
                  style={{ colorScheme: 'dark' }}
                >
                  {['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'].map(group => (
                    <option key={group} value={group} className="text-gray-900 bg-white font-medium">
                      {group}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[9px] uppercase font-bold tracking-widest text-white/50 block mb-1.5">
                  Quantity (Units)
                </label>
                <input 
                  type="number" 
                  min="1"
                  max="10"
                  value={formQuantity}
                  onChange={(e) => setFormQuantity(e.target.value)}
                  className="w-full h-[40px] rounded-xl bg-white/10 border border-white/15 px-3.5 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/40 transition-all font-semibold"
                />
              </div>
            </div>

            <button 
              type="submit" 
              className="w-full h-[42px] bg-white hover:bg-white/95 text-[#061E8A] hover:text-[#0A2BA8] rounded-xl font-bold text-[13px] transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 mt-4 outline-none border border-transparent"
            >
              <Send size={13.5} className="fill-current" />
              Submit Critical Request
            </button>
          </form>
        </div>

      </div>

      {/* MIDDLE ROW: PENDING TRANSFUSION REQUESTS TABLE */}
      <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col p-6">
        
        {/* Table Title and Header Actions */}
        <div className="flex flex-col sm:flex-row justify-between sm:items-center gap-4 mb-5">
          <div className="flex items-center gap-2.5">
            <span className="text-gray-500 shrink-0">
              <FileText size={20} className="text-gray-700" />
            </span>
            <h2 className="text-base font-bold text-gray-900 tracking-tight">Pending Transfusion Requests</h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button 
              onClick={() => Swal.fire({
                title: 'Export Requests Log',
                text: 'Preparing requests report in Excel format...',
                icon: 'info',
                confirmButtonColor: '#061E8A'
              })}
              className="flex items-center gap-1.5 px-6 py-2.5 border border-gray-250 bg-white hover:bg-gray-50 text-gray-750 font-bold text-[13.5px] rounded-lg transition-colors shadow-sm cursor-pointer outline-none shrink-0"
            >
              <Download size={13} />
              Export Log
            </button>
            <button 
              onClick={() => Swal.fire({
                title: 'All Transfusions List',
                text: 'Loading historic and current transfusion queue...',
                icon: 'info',
                confirmButtonColor: '#061E8A'
              })}
              className="flex items-center gap-1.5 px-6 py-2.5 bg-[#061E8A] hover:bg-[#0A2BA8] text-white rounded-lg text-[13.5px] font-bold transition-colors shadow-sm cursor-pointer outline-none shrink-0"
            >
              View All
            </button>
          </div>
        </div>

        {/* Requests Table */}
        <div className="overflow-x-auto border border-gray-150 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6 font-semibold">Request ID</th>
                <th className="py-4 px-6 font-semibold">Patient</th>
                <th className="py-4 px-6 font-semibold">Group</th>
                <th className="py-4 px-6 font-semibold">Units</th>
                <th className="py-4 px-6 font-semibold">Urgency</th>
                <th className="py-4 px-6 font-semibold">Status</th>
                <th className="py-4 px-6 font-semibold">Action</th>
              </tr>
            </thead>
            
            <tbody className="divide-y divide-gray-100">
              {requests.map((req) => (
                <tr 
                  key={req.id} 
                  className="text-[13px] text-gray-600 hover:bg-gray-50/40 transition-colors"
                >
                  {/* Request ID */}
                  <td className="py-4 px-6 font-bold text-gray-900">{req.id}</td>

                  {/* Patient Name with Avatar Bubble */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-3">
                      <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12px] shrink-0 shadow-xs border border-gray-100 ${req.avatarBg}`}>
                        {req.initials}
                      </div>
                      <span className="font-extrabold text-gray-950 text-[13.5px] tracking-tight">{req.patientName}</span>
                    </div>
                  </td>

                  {/* Blood Group */}
                  <td className="py-4 px-6 font-extrabold text-[#BA1A1A]">{req.group}</td>

                  {/* Units Requested */}
                  <td className="py-4 px-6 font-bold text-gray-900">{req.units}</td>

                  {/* Urgency Badge */}
                  <td className="py-4 px-6">
                    <span className={`px-2.5 py-1 text-[10.5px] font-extrabold rounded-full tracking-wide inline-flex items-center uppercase ${req.urgencyClass}`}>
                      {req.urgency}
                    </span>
                  </td>

                  {/* Status Indicator */}
                  <td className="py-4 px-6">
                    <div className="flex items-center gap-2">
                      <span className={`w-2 h-2 rounded-full ${req.statusDot} shrink-0`} />
                      <span className={`font-bold text-[12.5px] ${req.statusClass}`}>{req.status}</span>
                    </div>
                  </td>

                  {/* Action Trigger */}
                  <td className="py-4 px-6">
                    {req.status === 'Approved' ? (
                      <span className="text-gray-400 font-bold text-[12.5px] cursor-not-allowed select-none">
                        Approved
                      </span>
                    ) : (
                      <button 
                        onClick={() => handleApprove(req.id)}
                        className="text-[#061E8A] hover:text-[#0A2BA8] font-black text-[12.5px] hover:underline cursor-pointer outline-none bg-transparent border-none"
                      >
                        Approve
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

      </div>

      {/* BOTTOM ROW: INFORMATION & STATUS CARDS (3 columns) */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        
        {/* CARD 1: LAB PROTOCOL (Image Background Overlay) */}
        <div 
          className="rounded-2xl h-[165px] relative overflow-hidden border border-gray-250/30 shadow-sm flex flex-col justify-end p-5 cursor-pointer hover:shadow-md transition-shadow group"
          onClick={() => Swal.fire({
            title: 'Lab Protocol v4.2',
            text: 'Standard Operating Procedures for blood bank screening, typing, and safety matching updated successfully.',
            icon: 'info',
            confirmButtonColor: '#061E8A'
          })}
        >
          {/* Background image & gradient overlay */}
          <div 
            className="absolute inset-0 bg-cover bg-center transition-transform duration-700 group-hover:scale-105" 
            style={{ backgroundImage: `url(${bloodLabImg})` }} 
          />
          <div className="absolute inset-0 bg-gradient-to-t from-gray-950 via-gray-900/40 to-transparent" />

          {/* Content */}
          <div className="relative z-10 text-white">
            <span className="text-[9.5px] uppercase font-black tracking-widest text-white/50 block mb-1">
              Lab Protocol v4.2
            </span>
            <p className="text-[12.5px] font-bold text-white leading-snug">
              Standard operating procedures updated 2 days ago.
            </p>
          </div>
        </div>

        {/* CARD 2: STORAGE TEMPERATURE (Light Blue Card) */}
        <div className="bg-[#EFF6FF] rounded-2xl h-[165px] border border-blue-100 shadow-sm flex flex-col justify-between p-5 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                Storage Temperature
              </span>
              <span className="text-[20px] font-black text-[#061E8A] mt-2 leading-none">
                3.4°C <span className="text-green-600 text-sm font-extrabold ml-1">Optimal</span>
              </span>
            </div>
            
            {/* Thermometer Icon Container */}
            <div className="w-10 h-10 bg-white text-[#061E8A] rounded-lg flex items-center justify-center shrink-0 border border-blue-150 shadow-xs">
              <Thermometer size={18} />
            </div>
          </div>

          {/* Stabilization progress indicator */}
          <div className="w-full mt-auto">
            <div className="flex justify-between items-center text-[10.5px] font-semibold text-gray-500 mb-1.5">
              <span>Safety Margin</span>
              <span>85% stable</span>
            </div>
            <div className="w-full bg-blue-100 h-2 rounded-full overflow-hidden">
              <div className="bg-[#061E8A] h-full rounded-full" style={{ width: '85%' }} />
            </div>
          </div>
        </div>

        {/* CARD 3: DONOR DRIVE (White Card) */}
        <div className="bg-white rounded-2xl h-[165px] border border-gray-200 shadow-sm flex flex-col justify-between p-5 hover:shadow-md transition-shadow">
          <div className="flex justify-between items-start">
            <div className="flex flex-col">
              <h3 className="text-base font-extrabold text-gray-900 tracking-tight">Donor Drive</h3>
              <p className="text-[12.5px] text-gray-400 font-medium leading-relaxed mt-1">
                Next session: Tomorrow, 09:00 AM
              </p>
            </div>
            
            {/* Heart Icon Container */}
            <div className="w-10 h-10 bg-[#FFF5F5] text-[#BA1A1A] rounded-lg flex items-center justify-center shrink-0 border border-red-50">
              <Heart size={18} className="fill-current" />
            </div>
          </div>

          {/* Action Link */}
          <button 
            onClick={() => Swal.fire({
              title: 'Donor Schedule',
              text: 'Opening Donor Drive Scheduling Portal...',
              icon: 'success',
              confirmButtonColor: '#061E8A'
            })}
            className="text-[#061E8A] hover:text-[#0A2BA8] font-bold text-[13px] flex items-center gap-1.5 transition-colors cursor-pointer outline-none bg-transparent border-none text-left p-0 mt-4"
          >
            Manage Schedule
            <ArrowRight size={14} />
          </button>
        </div>

      </div>

    </div>
  );
};

export default BloodBank;
