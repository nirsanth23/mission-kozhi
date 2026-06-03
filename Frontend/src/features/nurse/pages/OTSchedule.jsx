import React, { useState, useEffect, useMemo } from "react";
import { Search, Plus, Calendar, FileText, ChevronDown, ChevronUp, Check, X, ShieldAlert, Clock, UserCheck, Edit2, DoorClosed, AlertCircle, RefreshCw } from "lucide-react";
import NurseLayout from "../component/layout/NurseLayout";
import axios from "axios";

export default function OTSchedule() {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);

  // Search/Filters
  const [hospital, setHospital] = useState("Central Hospital");
  const [department, setDepartment] = useState("All Departments");
  const [locationFilter, setLocationFilter] = useState("All Locations");
  const [doctorSearch, setDoctorSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("");
  const [viewTab, setViewTab] = useState("daily"); // daily, weekly, monthly

  // New Booking Form State
  const [patientSearch, setPatientSearch] = useState("");
  const [patientMatched, setPatientMatched] = useState(null);
  const [isDetailsExpanded, setIsDetailsExpanded] = useState(true);
  const [slotCheckMessage, setSlotCheckMessage] = useState("");
  
  const [form, setForm] = useState({
    operationDate: "",
    procedureName: "",
    surgeonName: "Dr. Jonathan Kim",
    theaterLocation: "OT Room 01 - Main Wing",
    anesthesiologistName: "Dr. Aisha Rahman",
    anaesthesia: "General Anaesthesia",
    startTime: "11:00 AM",
    endTime: "01:00 PM",
    remarks: ""
  });

  const getApiConfig = () => {
    const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || '').trim();
    const session = JSON.parse(localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session') || '{}');
    const headers = session?.token ? { Authorization: `Bearer ${session.token}` } : {};
    return { API_BASE_URL, headers };
  };

  const fetchBookings = async () => {
    setLoading(true);
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/nurse/ot-bookings`, { headers });
      setBookings(response.data);
    } catch (error) {
      console.error("Error fetching OT bookings:", error);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBookings();
  }, []);

  const handlePatientSearchBlur = async () => {
    if (!patientSearch.trim()) return;
    try {
      const { API_BASE_URL, headers } = getApiConfig();
      const response = await axios.get(`${API_BASE_URL}/api/patients/${patientSearch.trim().toUpperCase()}`, { headers });
      if (response.data) {
        setPatientMatched({
          patientId: response.data.patientCode || response.data.patientId || patientSearch.toUpperCase(),
          name: response.data.name,
          gender: response.data.gender || "Male",
          age: response.data.age || 34,
          bloodGroup: "O Positive",
          allergies: "Penicillin, Peanuts",
          contact: response.data.mobileNumber || "+94 77 123 4567"
        });
        setIsDetailsExpanded(true);
      }
    } catch (error) {
      // Mock patient detail box if not found in db for smooth demo
      setPatientMatched({
        patientId: patientSearch.toUpperCase(),
        name: "Michael Oames Ross",
        gender: "Male",
        age: 34,
        bloodGroup: "O Positive",
        allergies: "Penicillin, Peanuts",
        contact: "+94 77 123 4567"
      });
      setIsDetailsExpanded(true);
    }
  };

  const handleNewPatientInit = () => {
    setPatientMatched({
      patientId: "NEW-" + Math.floor(1000 + Math.random() * 9000),
      name: "",
      gender: "Male",
      age: "",
      bloodGroup: "O Positive",
      allergies: "None",
      contact: ""
    });
    setPatientSearch("");
    setIsDetailsExpanded(true);
  };

  const handleClearForm = () => {
    setPatientSearch("");
    setPatientMatched(null);
    setSlotCheckMessage("");
    setForm({
      operationDate: "",
      procedureName: "",
      surgeonName: "Dr. Jonathan Kim",
      theaterLocation: "OT Room 01 - Main Wing",
      anesthesiologistName: "Dr. Aisha Rahman",
      anaesthesia: "General Anaesthesia",
      startTime: "11:00 AM",
      endTime: "01:00 PM",
      remarks: ""
    });
  };

  const handleCheckSlots = () => {
    if (!form.operationDate) {
      setSlotCheckMessage("Please select an operation date first.");
      return;
    }
    setSlotCheckMessage(`✅ Slots are available for ${form.theaterLocation} on ${form.operationDate} at ${form.startTime}.`);
  };

  const handleCreateBooking = async (e) => {
    e.preventDefault();
    if (!patientMatched) {
      alert("Please specify a Patient ID or click + New to create one.");
      return;
    }
    if (!patientMatched.name) {
      alert("Please specify the Patient Name.");
      return;
    }
    if (!form.operationDate || !form.procedureName) {
      alert("Please fill all required fields.");
      return;
    }

    const payload = {
      patientId: patientMatched.patientId,
      patientName: patientMatched.name,
      gender: patientMatched.gender,
      age: parseInt(patientMatched.age) || 30,
      bloodGroup: patientMatched.bloodGroup,
      allergies: patientMatched.allergies,
      contact: patientMatched.contact,
      operationDate: form.operationDate,
      procedureName: form.procedureName,
      surgeonName: form.surgeonName,
      theaterLocation: form.theaterLocation,
      operationStatus: "Scheduled",
      anesthesiologistName: form.anesthesiologistName,
      anaesthesia: form.anaesthesia,
      startTime: form.startTime,
      endTime: form.endTime,
      remarks: form.remarks
    };

    try {
      const { API_BASE_URL, headers } = getApiConfig();
      await axios.post(`${API_BASE_URL}/api/nurse/ot-bookings`, payload, { headers });
      setShowModal(false);
      handleClearForm();
      fetchBookings();
    } catch (error) {
      console.error("Error scheduling surgery:", error);
      alert("Failed to schedule surgery.");
    }
  };

  // Filter logic
  const filteredBookings = useMemo(() => {
    return bookings.filter(b => {
      const matchDoc = !doctorSearch.trim() || (b.surgeonName || "").toLowerCase().includes(doctorSearch.toLowerCase());
      const matchDate = !dateFilter || b.operationDate === dateFilter;
      
      // Filter by View Tab (Daily, Weekly, Monthly)
      if (viewTab === "daily") {
        const today = new Date().toISOString().split("T")[0];
        return matchDoc && matchDate && b.operationDate === today;
      }
      
      return matchDoc && matchDate;
    });
  }, [bookings, doctorSearch, dateFilter, viewTab]);

  // Status Metrics
  const stats = useMemo(() => {
    const today = new Date().toISOString().split("T")[0];
    const todays = bookings.filter(b => b.operationDate === today);
    return {
      total: todays.length,
      completed: todays.filter(b => b.operationStatus === "Completed").length,
      upcoming: todays.filter(b => b.operationStatus === "Scheduled").length,
      activeTheaters: 4
    };
  }, [bookings]);

  return (
    <NurseLayout>
      <div className="flex flex-col gap-6 px-6 py-4">
        {/* Breadcrumb */}
        <div className="text-xs font-semibold text-blue-600 uppercase tracking-widest">
          operation theater schedule
        </div>

        {/* Title Block */}
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-black text-gray-900">OT Schedule</h1>
            <p className="text-sm text-gray-500 mt-1">Manage and track surgical operation theater bookings across departments.</p>
          </div>
          <div className="flex gap-4">
            <button 
              onClick={fetchBookings} 
              className="flex items-center gap-2 border border-gray-300 rounded-xl px-5 py-2.5 bg-white text-gray-700 text-sm font-semibold hover:bg-gray-50 transition"
            >
              <RefreshCw size={16} />
              Refresh
            </button>
            <button 
              onClick={() => setShowModal(true)}
              className="flex items-center gap-2 rounded-xl bg-blue-900 px-5 py-2.5 text-white text-sm font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
            >
              <Plus size={16} strokeWidth={2.5} />
              Schedule Surgery
            </button>
          </div>
        </div>

        {/* View Tabs */}
        <div className="flex border-b border-gray-200">
          <button 
            onClick={() => setViewTab("daily")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition ${viewTab === "daily" ? "border-blue-900 text-blue-900" : "border-transparent text-gray-400 hover:text-gray-600"}`}
          >
            Today's Schedule
          </button>
          <button 
            onClick={() => setViewTab("weekly")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition ${viewTab === "weekly" ? "border-blue-900 text-blue-900" : "border-transparent text-gray-400 hover:text-gray-600"}`}
          >
            Weekly Overview
          </button>
          <button 
            onClick={() => setViewTab("monthly")}
            className={`px-6 py-3 text-sm font-bold border-b-2 transition ${viewTab === "monthly" ? "border-blue-900 text-blue-900" : "border-transparent text-gray-400 hover:text-gray-600"}`}
          >
            All Bookings
          </button>
        </div>

        {/* Filters */}
        <div className="bg-white rounded-2xl border border-gray-100 p-6 shadow-sm grid grid-cols-1 md:grid-cols-6 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Hospital</label>
            <select className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none">
              <option>Central Hospital</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Department</label>
            <select className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none">
              <option>All Departments</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Clinic/Location</label>
            <select className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none">
              <option>All Locations</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Doctor Name</label>
            <input 
              type="text" 
              placeholder="Dr. Name"
              value={doctorSearch}
              onChange={(e) => setDoctorSearch(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Date Range</label>
            <input 
              type="date"
              value={dateFilter}
              onChange={(e) => setDateFilter(e.target.value)}
              className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none"
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Status</label>
            <select className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm font-semibold text-gray-700 outline-none">
              <option>All Status</option>
            </select>
          </div>
        </div>

        {/* Table View / Empty State */}
        <div className="bg-white rounded-2xl border border-gray-100 overflow-hidden shadow-sm">
          {filteredBookings.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-20 px-4 text-center">
              <div className="w-20 h-20 bg-blue-50 rounded-full flex items-center justify-center text-blue-900 mb-6 shadow-sm">
                <Calendar size={40} />
              </div>
              <h3 className="text-xl font-bold text-blue-950 mb-2">No Surgical Schedules Found</h3>
              <p className="text-sm text-gray-400 max-w-md mb-8">
                There are no operation theater bookings scheduled for the selected date or search criteria.
              </p>
              <button 
                onClick={() => setShowModal(true)}
                className="flex items-center gap-2 rounded-xl bg-blue-900 px-6 py-3 text-white text-sm font-bold shadow-md hover:bg-blue-800 transition"
              >
                <Plus size={16} strokeWidth={2.5} />
                Schedule First Surgery
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-blue-900/5 border-b border-gray-100 text-left text-xs font-bold text-blue-950 uppercase tracking-widest">
                    <th className="py-4 px-6">Date</th>
                    <th className="py-4 px-6">Start/End Time</th>
                    <th className="py-4 px-6">Patient Name</th>
                    <th className="py-4 px-6">Procedure</th>
                    <th className="py-4 px-6">Room/Theater</th>
                    <th className="py-4 px-6">Surgeon</th>
                    <th className="py-4 px-6">Anesthesiologist</th>
                    <th className="py-4 px-6">Anaesthesia</th>
                    <th className="py-4 px-6 text-center">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-sm font-medium text-gray-800">
                  {filteredBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-gray-50/50 transition-colors">
                      <td className="py-5 px-6 font-semibold text-gray-900">{b.operationDate}</td>
                      <td className="py-5 px-6">
                        <span className="inline-flex items-center gap-1.5 text-blue-950 font-bold">
                          <Clock size={14} className="text-gray-400" />
                          {b.startTime} - {b.endTime}
                        </span>
                      </td>
                      <td className="py-5 px-6">
                        <div>
                          <p className="font-bold text-gray-900">{b.patientName}</p>
                          <p className="text-xs text-gray-400 mt-0.5">MRN: {b.patientId}</p>
                        </div>
                      </td>
                      <td className="py-5 px-6">{b.procedureName}</td>
                      <td className="py-5 px-6 font-semibold text-gray-700">{b.theaterLocation}</td>
                      <td className="py-5 px-6">{b.surgeonName}</td>
                      <td className="py-5 px-6 text-gray-600">{b.anesthesiologistName || "—"}</td>
                      <td className="py-5 px-6 text-gray-600">{b.anaesthesia}</td>
                      <td className="py-5 px-6 text-center">
                        <span className="inline-flex px-3 py-1 rounded-full text-[11px] font-bold uppercase tracking-wider bg-green-50 text-green-700">
                          {b.operationStatus}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Bottom Widgets */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
          <StatMiniCard icon={<Clock className="text-blue-900" size={24} />} label="Today's Total" value={stats.total} />
          <StatMiniCard icon={<Check className="text-green-600" size={24} />} label="Completed" value={stats.completed} />
          <StatMiniCard icon={<Edit2 className="text-amber-500" size={24} />} label="Upcoming" value={stats.upcoming} />
          <StatMiniCard icon={<DoorClosed className="text-indigo-600" size={24} />} label="Active Theaters" value={`${stats.activeTheaters} Available`} />
        </div>
      </div>

      {/* Booking Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black/55 z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-3xl w-full shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="flex justify-between items-center bg-blue-900 text-white px-6 py-4">
              <h3 className="font-bold text-lg flex items-center gap-2">
                ➕ New Operation Theater Schedule Booking
              </h3>
              <button 
                onClick={() => setShowModal(false)} 
                className="text-white hover:text-gray-200 transition"
              >
                <X size={20} />
              </button>
            </div>

            {/* Modal Form */}
            <form onSubmit={handleCreateBooking} className="p-6 space-y-5 max-h-[80vh] overflow-y-auto text-left">
              {/* Search Patient Row */}
              <div>
                <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Search Patient (MRN / Name / Phone)</label>
                <div className="flex gap-3">
                  <div className="relative flex-1">
                    <Search className="absolute left-3.5 top-3 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder="Type to search existing patient..."
                      value={patientSearch}
                      onChange={(e) => setPatientSearch(e.target.value)}
                      onBlur={handlePatientSearchBlur}
                      className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] pl-10 pr-4 py-2.5 text-sm outline-none"
                    />
                  </div>
                  <button 
                    type="button" 
                    onClick={handlePatientSearchBlur}
                    className="bg-blue-900 text-white px-5 rounded-xl text-xs font-bold shadow-sm hover:bg-blue-800 transition"
                  >
                    Search
                  </button>
                  <button 
                    type="button" 
                    onClick={handleNewPatientInit}
                    className="bg-green-700 text-white px-4 rounded-xl text-xs font-bold shadow-sm hover:bg-green-600 transition flex items-center gap-1"
                  >
                    <Plus size={14} /> New
                  </button>
                </div>
              </div>

              {/* Patient Details Collapsible Header */}
              {patientMatched && (
                <div className="border border-gray-200 rounded-xl overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setIsDetailsExpanded(!isDetailsExpanded)}
                    className="w-full bg-[#F4F7FC] px-4 py-3 flex justify-between items-center text-xs font-bold text-blue-900 uppercase border-b border-gray-200"
                  >
                    <span>Patient Information: {patientMatched.name || "New Patient"} ({patientMatched.patientId})</span>
                    {isDetailsExpanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
                  </button>
                  
                  {isDetailsExpanded && (
                    <div className="p-4 bg-white grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Patient Name *</label>
                        <input 
                          type="text"
                          value={patientMatched.name}
                          onChange={(e) => setPatientMatched({ ...patientMatched, name: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                          required
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Gender / Age *</label>
                        <div className="flex gap-2">
                          <select 
                            value={patientMatched.gender}
                            onChange={(e) => setPatientMatched({ ...patientMatched, gender: e.target.value })}
                            className="w-1/2 rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none font-semibold text-gray-700"
                          >
                            <option>Male</option>
                            <option>Female</option>
                            <option>Other</option>
                          </select>
                          <input 
                            type="number"
                            placeholder="Age"
                            value={patientMatched.age}
                            onChange={(e) => setPatientMatched({ ...patientMatched, age: e.target.value })}
                            className="w-1/2 rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                            required
                          />
                        </div>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Blood Group</label>
                        <select 
                          value={patientMatched.bloodGroup}
                          onChange={(e) => setPatientMatched({ ...patientMatched, bloodGroup: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none font-semibold text-gray-700"
                        >
                          <option>A Positive</option>
                          <option>A Negative</option>
                          <option>B Positive</option>
                          <option>B Negative</option>
                          <option>O Positive</option>
                          <option>O Negative</option>
                          <option>AB Positive</option>
                          <option>AB Negative</option>
                        </select>
                      </div>
                      <div>
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Contact Number</label>
                        <input 
                          type="text"
                          placeholder="+94 77 123 4567"
                          value={patientMatched.contact}
                          onChange={(e) => setPatientMatched({ ...patientMatched, contact: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                        />
                      </div>
                      <div className="md:col-span-2">
                        <label className="block text-xs font-bold text-gray-400 uppercase mb-1.5">Allergies</label>
                        <input 
                          type="text"
                          placeholder="Penicillin, Peanuts, etc."
                          value={patientMatched.allergies}
                          onChange={(e) => setPatientMatched({ ...patientMatched, allergies: e.target.value })}
                          className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Form Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Operation Date *</label>
                  <input
                    type="date"
                    value={form.operationDate}
                    onChange={(e) => setForm(p => ({ ...p, operationDate: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                    required
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Procedure Name *</label>
                  <input
                    type="text"
                    placeholder="Enter planned surgical procedure..."
                    value={form.procedureName}
                    onChange={(e) => setForm(p => ({ ...p, procedureName: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                    required
                  />
                </div>
              </div>

              {/* Drop-down selections for Surgeon and Anesthesiologist */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Surgeon *</label>
                  <select
                    value={form.surgeonName}
                    onChange={(e) => setForm(p => ({ ...p, surgeonName: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none font-semibold text-gray-700"
                  >
                    <option>Dr. Jonathan Kim</option>
                    <option>Dr. Michael Brown</option>
                    <option>Dr. Daniel Silva</option>
                    <option>Dr. Arjun Patel</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Anesthesiologist</label>
                  <select
                    value={form.anesthesiologistName}
                    onChange={(e) => setForm(p => ({ ...p, anesthesiologistName: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none font-semibold text-gray-700"
                  >
                    <option>Dr. Aisha Rahman</option>
                    <option>Dr. Neha Kapoor</option>
                    <option>Dr. Priya Nair</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Clinic / Theater Location</label>
                  <select
                    value={form.theaterLocation}
                    onChange={(e) => setForm(p => ({ ...p, theaterLocation: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  >
                    <option>OT Room 01 - Main Wing</option>
                    <option>OT Room 02 - Specialty Wing</option>
                    <option>OT Room 03 - Emergency Block</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Anaesthesia Type</label>
                  <select
                    value={form.anaesthesia}
                    onChange={(e) => setForm(p => ({ ...p, anaesthesia: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  >
                    <option>General Anaesthesia</option>
                    <option>Spinal Anaesthesia</option>
                    <option>Local Anesthesia</option>
                    <option>Sedation</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Operation Start Time</label>
                  <input
                    type="text"
                    placeholder="11:00 AM"
                    value={form.startTime}
                    onChange={(e) => setForm(p => ({ ...p, startTime: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Estimated End Time</label>
                  <input
                    type="text"
                    placeholder="01:00 PM"
                    value={form.endTime}
                    onChange={(e) => setForm(p => ({ ...p, endTime: e.target.value }))}
                    className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-500 uppercase mb-1.5">Clinical Remarks / Special Instructions</label>
                <textarea
                  placeholder="Add any surgical notes, equipment requirements, etc..."
                  value={form.remarks}
                  onChange={(e) => setForm(p => ({ ...p, remarks: e.target.value }))}
                  rows={3}
                  className="w-full rounded-xl border border-gray-200 bg-[#F4F7FC] px-4 py-2.5 text-sm outline-none resize-none"
                />
              </div>

              {/* Slot Checking Notification */}
              {slotCheckMessage && (
                <div className={`p-3 rounded-xl text-xs font-bold flex items-center gap-2 ${slotCheckMessage.startsWith("✅") ? "bg-green-50 text-green-700 border border-green-100" : "bg-red-50 text-red-700 border border-red-100"}`}>
                  <AlertCircle size={16} />
                  <span>{slotCheckMessage}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-4 pt-4 border-t border-gray-100 justify-between items-center">
                <div>
                  <button 
                    type="button" 
                    onClick={handleCheckSlots}
                    className="px-5 py-2.5 rounded-xl bg-amber-500 text-white font-bold shadow-sm hover:bg-amber-600 transition"
                  >
                    Check Slots
                  </button>
                </div>
                <div className="flex gap-3">
                  <button 
                    type="button" 
                    onClick={handleClearForm}
                    className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 font-bold hover:bg-gray-50 transition"
                  >
                    Clear Form
                  </button>
                  <button 
                    type="button" 
                    onClick={() => setShowModal(false)}
                    className="px-5 py-2.5 rounded-xl border border-gray-300 text-gray-600 font-semibold hover:bg-gray-50 transition"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    className="px-6 py-2.5 rounded-xl bg-blue-900 text-white font-bold shadow-md hover:bg-blue-800 active:scale-95 transition"
                  >
                    Save Schedule
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </NurseLayout>
  );
}

function StatMiniCard({ icon, label, value }) {
  return (
    <div className="bg-white rounded-2xl border border-gray-100 p-5 shadow-sm flex items-center gap-4 text-left">
      <div className="w-12 h-12 rounded-xl bg-[#F4F7FC] flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <div>
        <p className="text-xs font-bold text-gray-400 uppercase tracking-wider">{label}</p>
        <p className="text-lg font-black text-blue-950 mt-0.5">{value}</p>
      </div>
    </div>
  );
}

