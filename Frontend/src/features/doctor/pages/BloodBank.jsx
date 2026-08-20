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
import Swal from '../utils/DoctorSwal';
import bloodLabImg from '../../../assets/blood_lab.png';

import { getPendingTransfusionRequests, createTransfusionRequest, getBloodInventory } from '../api/bloodBankApi';
import { getDoctorPatient, getAllRegisteredPatients } from '../api/patientsApi';


const BloodBank = () => {
  // Live Blood Stock Inventory State
  const [inventory, setInventory] = useState({
    'A+': 0,
    'O+': 0,
    'B-': 0,
    'AB+': 0,
    'A-': 0,
    'O-': 0,
    'B+': 0,
    'AB-': 0
  });

  // Pending Transfusion Requests List State
  const [requests, setRequests] = useState([]);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  // Auto-complete suggestion states
  const [allRegisteredPatients, setAllRegisteredPatients] = useState([]);
  const [idSuggestions, setIdSuggestions] = useState([]);
  const [nameSuggestions, setNameSuggestions] = useState([]);
  const [showIdDropdown, setShowIdDropdown] = useState(false);
  const [showNameDropdown, setShowNameDropdown] = useState(false);

  const fetchInventory = async () => {
    try {
      const inv = await getBloodInventory();
      setInventory(inv);
    } catch (err) {
      console.error('Failed to fetch blood inventory:', err);
    }
  };

  const fetchRequests = async () => {
    try {
      setLoading(true);
      setError('');
      const data = await getPendingTransfusionRequests();
      setRequests(data);
    } catch (err) {
      console.error('Failed to fetch pending requests:', err);
      setError('Failed to fetch pending requests from database.');
    } finally {
      setLoading(false);
    }
  };

  const fetchAllPatients = async () => {
    try {
      const patients = await getAllRegisteredPatients();
      setAllRegisteredPatients(patients);
    } catch (err) {
      console.error('Failed to fetch registered patients:', err);
    }
  };

  // Fetch pending requests and all registered patients on mount and background poll
  useEffect(() => {
    fetchRequests();
    fetchAllPatients();
    fetchInventory();

    const interval = setInterval(() => {
      fetchRequests();
      fetchInventory();
    }, 4000);

    const handleSync = () => {
      fetchRequests();
      fetchInventory();
    };

    window.addEventListener("focus", handleSync);
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        fetchRequests();
        fetchInventory();
      }
    };
    document.addEventListener("visibilitychange", handleVisibility);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleSync);
      document.removeEventListener("visibilitychange", handleVisibility);
    };
  }, []);

  // Form State
  const [formPatientId, setFormPatientId] = useState('');
  const [formPatientName, setFormPatientName] = useState('');
  const [formUrgency, setFormUrgency] = useState('Emergency');
  const [formBloodGroup, setFormBloodGroup] = useState('A+');
  const [formQuantity, setFormQuantity] = useState('1');

  // Input Handlers and Auto-fill matching logic
  const handleIdInputChange = (val) => {
    setFormPatientId(val);
    const cleanId = val.trim();
    if (!cleanId) {
      setIdSuggestions(allRegisteredPatients);
      setShowIdDropdown(true);
      setFormPatientName('');
      return;
    }

    // Filter suggestions based on typed value
    const matches = allRegisteredPatients.filter(p =>
      p.patientCode && p.patientCode.toLowerCase().includes(cleanId.toLowerCase())
    );
    setIdSuggestions(matches);
    setShowIdDropdown(true);

    // If there is an exact match typed, auto-fill the name
    const exactMatch = allRegisteredPatients.find(p =>
      p.patientCode && p.patientCode.toLowerCase() === cleanId.toLowerCase()
    );
    if (exactMatch) {
      setFormPatientName(exactMatch.name);
    } else {
      setFormPatientName('');
    }
  };

  const handleIdInputFocus = () => {
    const cleanId = formPatientId.trim();
    if (!cleanId) {
      setIdSuggestions(allRegisteredPatients);
    } else {
      const matches = allRegisteredPatients.filter(p =>
        p.patientCode && p.patientCode.toLowerCase().includes(cleanId.toLowerCase())
      );
      setIdSuggestions(matches);
    }
    setShowIdDropdown(true);
  };

  const handleSelectIdPatient = (patient) => {
    setFormPatientId(patient.patientCode);
    setFormPatientName(patient.name);
    setIdSuggestions([]);
    setShowIdDropdown(false);
  };

  const handleNameInputChange = (val) => {
    setFormPatientName(val);
    const cleanName = val.trim();
    if (!cleanName) {
      setNameSuggestions(allRegisteredPatients);
      setShowNameDropdown(true);
      setFormPatientId('');
      return;
    }

    // Filter suggestions based on typed value
    const matches = allRegisteredPatients.filter(p =>
      p.name && p.name.toLowerCase().includes(cleanName.toLowerCase())
    );
    setNameSuggestions(matches);
    setShowNameDropdown(true);

    // If there is an exact match typed, auto-fill the ID
    const exactMatch = allRegisteredPatients.find(p =>
      p.name && p.name.toLowerCase() === cleanName.toLowerCase()
    );
    if (exactMatch) {
      setFormPatientId(exactMatch.patientCode);
    } else {
      setFormPatientId('');
    }
  };

  const handleNameInputFocus = () => {
    const cleanName = formPatientName.trim();
    if (!cleanName) {
      setNameSuggestions(allRegisteredPatients);
    } else {
      const matches = allRegisteredPatients.filter(p =>
        p.name && p.name.toLowerCase().includes(cleanName.toLowerCase())
      );
      setNameSuggestions(matches);
    }
    setShowNameDropdown(true);
  };

  const handleSelectNamePatient = (patient) => {
    setFormPatientName(patient.name);
    setFormPatientId(patient.patientCode);
    setNameSuggestions([]);
    setShowNameDropdown(false);
  };

  // Request Submission Handler
  const handleSubmitRequest = async (e) => {
    e.preventDefault();

    if (!formPatientId.trim()) {
      Swal.fire({
        title: 'Missing Details',
        text: 'Please enter a Patient ID to submit a request.',
        icon: 'warning',
        confirmButtonColor: '#061E8A'
      });
      return;
    }

    if (!formPatientName) {
      Swal.fire({
        title: 'Invalid Patient',
        text: 'Cannot request transfusion for an unregistered patient. Please input a valid Patient ID.',
        icon: 'error',
        confirmButtonColor: '#BA1A1A'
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


    if (submitting) return;

    try {
      setSubmitting(true);
      const payload = {
        patientId: formPatientId.trim(),
        bloodGroup: formBloodGroup,
        units: qty,
        urgency: formUrgency
      };

      const newRequest = await createTransfusionRequest(payload);
      console.log('Created request:', newRequest);
      setRequests(prev => [newRequest, ...prev]);

      window.dispatchEvent(new Event("blood_requests_updated"));
      window.dispatchEvent(new Event("admin_notifications_updated"));

      // Toast Notification
      Swal.fire({
        toast: true,
        position: 'top-end',
        showConfirmButton: false,
        timer: 3000,
        icon: 'success',
        title: `Critical Request ${newRequest.id} Submitted`
      });

      // Reset Form
      setFormPatientId('');
      setFormPatientName('');
      setFormUrgency('Emergency');
      setFormBloodGroup('A+');
      setFormQuantity('1');
      fetchInventory();
    } catch (err) {
      console.error('Failed to submit transfusion request:', err);
      Swal.fire({
        title: 'Submission Failed',
        text: err?.response?.data?.message || err?.message || 'Could not save the transfusion request to the database. Please try again.',
        icon: 'error',
        confirmButtonColor: '#BA1A1A'
      });
    } finally {
      setSubmitting(false);
    }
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
                  className={`rounded-xl p-4 border flex flex-col justify-between transition-all duration-300 ${isLow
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
                      className={`h-full rounded-full transition-all duration-500 ${isLow ? 'bg-[#BA1A1A]' : 'bg-[#061E8A]'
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
            <div className="grid grid-cols-2 gap-3.5">
              <div className="relative">
                <label className="text-[9px] uppercase font-bold tracking-widest text-white/50 block mb-1.5">
                  Patient ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. HMS1"
                  value={formPatientId}
                  onChange={(e) => handleIdInputChange(e.target.value)}
                  onFocus={handleIdInputFocus}
                  onBlur={() => setTimeout(() => setShowIdDropdown(false), 200)}
                  className="w-full h-[40px] rounded-xl bg-white/10 border border-white/15 px-3.5 text-[13px] text-white placeholder-white/35 outline-none focus:ring-1 focus:ring-white/40 focus:border-white/40 transition-all font-medium"
                />

                {showIdDropdown && idSuggestions.length > 0 && (
                  <div className="absolute z-20 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-[#04166E] border border-white/20 rounded-xl shadow-lg divide-y divide-white/5 scrollbar-thin">
                    {idSuggestions.map(p => (
                      <div
                        key={p.patientCode}
                        onMouseDown={() => handleSelectIdPatient(p)}
                        className="px-3.5 py-2 text-[12.5px] text-white/90 hover:bg-white/10 cursor-pointer transition-colors flex justify-between items-center"
                      >
                        <span className="font-semibold text-white">{p.patientCode}</span>
                        <span className="text-white/40 text-[11px]">{p.name}</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <label className="text-[9px] uppercase font-bold tracking-widest text-white/50 block mb-1.5">
                  Urgency
                </label>
                <select
                  value={formUrgency}
                  onChange={(e) => setFormUrgency(e.target.value)}
                  className="w-full h-[40px] rounded-xl bg-white/10 border border-white/15 px-3 text-[13px] text-white outline-none focus:ring-1 focus:ring-white/40 cursor-pointer font-semibold"
                  style={{ colorScheme: 'dark' }}
                >
                  {['Emergency', 'Scheduled'].map(urg => (
                      <option key={urg} value={urg} className="text-gray-900 bg-white font-medium">{urg}</option>
                    ))}
                </select>
              </div>
            </div>

            <div className="relative">
              <label className="text-[9px] uppercase font-bold tracking-widest text-white/50 block mb-1.5">
                Patient Name
              </label>
              <input
                type="text"
                placeholder="Type name to search..."
                value={formPatientName}
                onChange={(e) => handleNameInputChange(e.target.value)}
                onFocus={handleNameInputFocus}
                onBlur={() => setTimeout(() => setShowNameDropdown(false), 200)}
                className="w-full h-[40px] rounded-xl bg-white/10 border border-white/15 px-3.5 text-[13px] text-white placeholder-white/35 outline-none focus:ring-1 focus:ring-white/40 focus:border-white/40 transition-all font-medium"
              />

              {showNameDropdown && nameSuggestions.length > 0 && (
                <div className="absolute z-20 left-0 right-0 mt-1 max-h-40 overflow-y-auto bg-[#04166E] border border-white/20 rounded-xl shadow-lg divide-y divide-white/5 scrollbar-thin">
                  {nameSuggestions.map(p => (
                    <div
                      key={p.patientCode}
                      onMouseDown={() => handleSelectNamePatient(p)}
                      className="px-3.5 py-2 text-[12.5px] text-white/90 hover:bg-white/10 cursor-pointer transition-colors flex justify-between items-center"
                    >
                      <span className="font-semibold text-white">{p.name}</span>
                      <span className="text-white/40 text-[11px]">{p.patientCode}</span>
                    </div>
                  ))}
                </div>
              )}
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
              disabled={submitting}
              className="w-full h-[42px] bg-white hover:bg-white/95 text-[#061E8A] hover:text-[#0A2BA8] rounded-xl font-bold text-[13px] transition-all cursor-pointer shadow-md flex items-center justify-center gap-2 mt-4 outline-none border border-transparent disabled:opacity-60"
            >
              <Send size={13.5} className="fill-current" />
              {submitting ? "Submitting Request..." : "Submit Critical Request"}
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
        </div>

        {/* Requests Table */}
        <div className="overflow-x-auto border border-gray-150 rounded-xl">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                <th className="py-4 px-6 font-semibold w-[12%]">Request ID</th>
                <th className="py-4 px-6 font-semibold w-[15%]">Patient ID</th>
                <th className="py-4 px-6 font-semibold w-[28%]">Patient Name</th>
                <th className="py-4 px-6 font-semibold w-[10%] text-center">Group</th>
                <th className="py-4 px-6 font-semibold w-[10%] text-center">Units</th>
                <th className="py-4 px-6 font-semibold w-[13%]">Urgency</th>
                <th className="py-4 px-6 font-semibold w-[12%]">Status</th>
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400 italic">
                    Loading pending transfusion requests...
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-[#BA1A1A] italic">
                    {error}
                  </td>
                </tr>
              ) : requests.length === 0 ? (
                <tr>
                  <td colSpan="7" className="text-center py-12 text-gray-400 italic">
                    No pending transfusion requests.
                  </td>
                </tr>
              ) : (
                requests.map((req) => (
                  <tr
                    key={req.id}
                    className="text-[13px] text-gray-600 hover:bg-gray-50/40 transition-colors"
                  >
                    {/* Request ID */}
                    <td className="py-4 px-6 font-bold text-gray-900 w-[12%]">{req.id}</td>

                    {/* Patient ID */}
                    <td className="py-4 px-6 font-semibold text-gray-700 w-[15%]">{req.patientId}</td>

                    {/* Patient Name with Avatar Bubble */}
                    <td className="py-4 px-6 w-[28%]">
                      <div className="flex items-center gap-3">
                        <div className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12px] shrink-0 shadow-xs border border-gray-100 ${req.avatarBg}`}>
                          {req.initials}
                        </div>
                        <span className="font-extrabold text-gray-950 text-[13.5px] tracking-tight">{req.patientName}</span>
                      </div>
                    </td>

                    {/* Blood Group */}
                    <td className="py-4 px-6 font-extrabold text-[#BA1A1A] text-center w-[10%]">{req.group}</td>

                    {/* Units Requested */}
                    <td className="py-4 px-6 font-bold text-gray-900 text-center w-[10%]">{req.units}</td>

                    {/* Urgency Badge */}
                    <td className="py-4 px-6 w-[13%]">
                      <span className={`px-2.5 py-1 text-[10.5px] font-extrabold rounded-full tracking-wide inline-flex items-center uppercase ${req.urgencyClass}`}>
                        {req.urgency}
                      </span>
                    </td>

                    {/* Status Indicator */}
                    <td className="py-4 px-6 w-[12%]">
                      <div className="flex items-center gap-2">
                        <span className={`w-2 h-2 rounded-full ${req.statusDot} shrink-0`} />
                        <span className={`font-bold text-[12.5px] ${req.statusClass}`}>{req.status}</span>
                      </div>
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
};

export default BloodBank;
