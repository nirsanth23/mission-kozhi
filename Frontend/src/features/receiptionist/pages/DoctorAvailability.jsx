import React, { useState, useEffect } from "react";
import { 
  Calendar, RefreshCw, Search, Users, Clock, Moon, 
  ChevronLeft, ChevronRight, Bell, FileText, CalendarCheck, 
  MapPin, CheckCircle, HelpCircle, Edit, Save, X
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import Swal from "sweetalert2";
import { getAuthHeaders } from "../services/receptionistService";

export default function DoctorAvailability() {
  const navigate = useNavigate();

  // Filter States
  const [selectedDept, setSelectedDept] = useState("All Departments");
  const [selectedSpec, setSelectedSpec] = useState("All Specializations");
  // Get today's date in YYYY-MM-DD format based on local time
  const getTodayString = () => {
    const d = new Date();
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [selectedDate, setSelectedDate] = useState(getTodayString);
  const [location, setLocation] = useState("MG Road, Bangalore");
  const [searchQuery, setSearchQuery] = useState("");
  
  // Data States
  const [doctorsList, setDoctorsList] = useState([]);
  const [stats, setStats] = useState({
    availableDoctors: 0,
    availableDoctorsPct: 0,
    fullyBooked: 0,
    fullyBookedPct: 0,
    onLeave: 0,
    onLeavePct: 0,
    unavailable: 0,
    unavailablePct: 0,
    openSlots: 0,
    openSlotsMorning: 0,
    openSlotsAfternoon: 0,
    openSlotsEvening: 0
  });

  const [departments, setDepartments] = useState(["All Departments"]);
  const [specializations, setSpecializations] = useState(["All Specializations"]);
  const [isLoading, setIsLoading] = useState(true);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 6;

  // Selected Doctor Schedule Modal
  const [selectedDoctorForSchedule, setSelectedDoctorForSchedule] = useState(null);
  const [doctorScheduleConfig, setDoctorScheduleConfig] = useState(null);
  const [isScheduleModalOpen, setIsScheduleModalOpen] = useState(false);
  const [isNotesModalOpen, setIsNotesModalOpen] = useState(false);
  const [notesDoc, setNotesDoc] = useState(null);
  const [tempNotes, setTempNotes] = useState("");

  // Fetch Departments
  useEffect(() => {
    const fetchSpecs = async () => {
      try {
        const response = await fetch("/api/doctors/specializations", {
          headers: getAuthHeaders()
        });
        if (response.ok) {
          const data = await response.json();
          setDepartments(["All Departments", ...data]);
          setSpecializations(["All Specializations", ...data]);
        }
      } catch (err) {
        console.error("Failed to fetch specializations:", err);
      }
    };
    fetchSpecs();
  }, []);

  // Fetch Availability Data
  const fetchData = async () => {
    setIsLoading(true);
    try {
      const queryParams = new URLSearchParams();
      queryParams.append("date", selectedDate);
      if (selectedDept !== "All Departments") {
        queryParams.append("department", selectedDept);
      }
      if (searchQuery.trim() !== "") {
        queryParams.append("query", searchQuery);
      }

      const response = await fetch(`/api/doctor-availabilities?${queryParams.toString()}`, {
        headers: getAuthHeaders()
      });

      if (response.ok) {
        const data = await response.json();
        setDoctorsList(data.doctors || []);
        if (data.stats) {
          setStats(data.stats);
        }
      } else {
        console.error("Failed to fetch doctor availability");
      }
    } catch (err) {
      console.error("Error fetching data:", err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [selectedDate, selectedDept, searchQuery]);

  const handleApplyFilters = () => {
    if (selectedSpec !== "All Specializations") {
      setSelectedDept(selectedSpec);
    }
    fetchData();
  };

  const handleClearFilters = () => {
    setSelectedDept("All Departments");
    setSelectedSpec("All Specializations");
    setSelectedDate(getTodayString());
    setLocation("MG Road, Bangalore");
    setSearchQuery("");
  };

  const handleNotifyPatient = (doc) => {
    Swal.fire({
      title: "Notify Patients?",
      text: `Do you want to send an SMS/Email notification about Dr. ${doc.name}'s availability status?`,
      icon: "question",
      showCancelButton: true,
      confirmButtonText: "Yes, Send",
      confirmButtonColor: "#061E8A",
      cancelButtonColor: "#6B7280"
    }).then((result) => {
      if (result.isConfirmed) {
        Swal.fire({
          title: "Notification Sent",
          text: `Patients waiting for Dr. ${doc.name} have been notified.`,
          icon: "success",
          timer: 1500,
          showConfirmButton: false
        });
      }
    });
  };

  const openScheduleModal = async (doc) => {
    setSelectedDoctorForSchedule(doc);
    try {
      const response = await fetch(`/api/admin/doctor-duty-fee/config?doctorName=${encodeURIComponent(doc.name)}&specialization=${encodeURIComponent(doc.specialization)}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setDoctorScheduleConfig(data);
        setIsScheduleModalOpen(true);
      } else {
        Swal.fire("Error", "Could not fetch doctor schedule configuration", "error");
      }
    } catch (err) {
      console.error("Error fetching doctor schedule config:", err);
    }
  };

  const openNotesModal = (doc) => {
    setNotesDoc(doc);
    setTempNotes(doc.notes || "");
    setIsNotesModalOpen(true);
  };

  const handleSaveNotes = async () => {
    try {
      const response = await fetch(`/api/doctor-availabilities/notes?doctorId=${notesDoc.doctorId}&date=${selectedDate}`, {
        method: "PUT",
        headers: {
          ...getAuthHeaders(),
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ notes: tempNotes })
      });

      if (response.ok) {
        Swal.fire({
          title: "Success",
          text: "Availability notes updated",
          icon: "success",
          timer: 1000,
          showConfirmButton: false
        });
        setIsNotesModalOpen(false);
        fetchData();
      } else {
        Swal.fire("Error", "Failed to save notes", "error");
      }
    } catch (err) {
      console.error("Error saving notes:", err);
    }
  };

  // Pagination Logic
  const indexOfLastItem = currentPage * itemsPerPage;
  const indexOfFirstItem = indexOfLastItem - itemsPerPage;
  const currentDoctors = doctorsList.slice(indexOfFirstItem, indexOfLastItem);
  const totalPages = Math.ceil(doctorsList.length / itemsPerPage);

  const formatDateText = (dateStr) => {
    if (!dateStr) return "";
    const date = new Date(dateStr.replace(/-/g, "/"));
    const monthShort = date.toLocaleDateString('en-US', { month: 'short' });
    const dayNum = date.getDate();
    const yearNum = date.getFullYear();
    
    if (dateStr === getTodayString()) {
      return `Today, ${monthShort} ${dayNum}, ${yearNum}`;
    } else {
      const weekdayLong = date.toLocaleDateString('en-US', { weekday: 'long' });
      return `${weekdayLong}, ${monthShort} ${dayNum}, ${yearNum}`;
    }
  };

  return (
    <div className="bg-[#F8FAFC] min-h-screen p-8 font-sans">
      
      {/* Header Section */}
      <div className="flex justify-between items-start mb-8">
        <div>
          <p className="text-[#061E8A] text-sm font-medium mb-1 font-['Inter',sans-serif]">Dashboard</p>
          <h1 className="text-[30px] font-bold text-[#061E8A] leading-[36px] mb-2 font-['Inter',sans-serif]">Doctor Availability</h1>
          <p className="text-[#6B7280] text-[14px] font-normal leading-[20px] font-['Inter',sans-serif]">Check doctor schedules, availability, and book appointments.</p>
        </div>
        <div className="flex items-center gap-3">
          {/* Date Selector Badge (Left) */}
          <div className="flex items-center gap-2 bg-white px-4 py-2 h-[38px] rounded-lg shadow-sm border border-[#CBD5E1] cursor-pointer hover:bg-gray-50 transition">
            <Calendar size={18} className="text-[#061E8A]" />
            <span className="text-sm font-semibold text-gray-700">{formatDateText(selectedDate)}</span>
            <ChevronRight size={16} className="text-gray-400 rotate-90" />
          </div>
          
          {/* Refresh Button (Right) */}
          <button 
            onClick={fetchData} 
            className="flex items-center gap-2 bg-white px-4 py-2 h-[38px] rounded-lg border border-[#CBD5E1] text-[#061E8A] hover:bg-gray-50 transition font-semibold text-sm shadow-sm"
          >
            <RefreshCw size={16} className={`text-[#061E8A] ${isLoading ? 'animate-spin' : ''}`} />
            Refresh
          </button>
        </div>
      </div>

      {/* Main Grid */}
      <div className="grid grid-cols-12 gap-8">
        
        {/* Left Column (Filters and Table) */}
        <div className="col-span-12 lg:col-span-8 space-y-6">
          
          {/* Filters Card */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4 mb-4">
              
              {/* Department */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">Department</label>
                <select
                  value={selectedDept}
                  onChange={(e) => setSelectedDept(e.target.value)}
                  className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-[#061E8A] transition outline-none font-semibold text-gray-700"
                >
                  {departments.map((dept, idx) => (
                    <option key={idx} value={dept}>{dept}</option>
                  ))}
                </select>
              </div>

              {/* Date */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-[#061E8A] transition outline-none font-semibold text-gray-700"
                />
              </div>

              {/* Specialization */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">Specialization</label>
                <select
                  value={selectedSpec}
                  onChange={(e) => setSelectedSpec(e.target.value)}
                  className="w-full h-11 rounded-xl border border-gray-200 bg-white px-3 text-sm focus:border-[#061E8A] transition outline-none font-semibold text-gray-700"
                >
                  {specializations.map((spec, idx) => (
                    <option key={idx} value={spec}>{spec}</option>
                  ))}
                </select>
              </div>

              {/* Branch / Location */}
              <div>
                <label className="block text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-2 ml-1">Branch / Location</label>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                    <MapPin size={16} />
                  </span>
                  <input
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    className="w-full h-11 rounded-xl border border-gray-200 bg-white pl-9 pr-3 text-sm focus:border-[#061E8A] transition outline-none font-semibold text-gray-700"
                    placeholder="Location"
                  />
                </div>
              </div>

            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                onClick={handleClearFilters}
                className="h-11 px-6 rounded-xl border border-gray-200 text-sm font-bold text-gray-600 hover:bg-gray-50 transition cursor-pointer"
              >
                Clear
              </button>
              <button
                onClick={handleApplyFilters}
                className="h-11 px-8 rounded-xl bg-[#061E8A] text-sm font-bold text-white shadow-lg shadow-[#061E8A]/10 hover:opacity-90 transition cursor-pointer"
              >
                Apply Filters
              </button>
            </div>
          </div>

          {/* Doctors List Card */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 overflow-hidden">
            
            {/* Table Header Controls */}
            <div className="p-6 flex flex-col sm:flex-row justify-between items-center bg-white gap-4">
              <span className="text-sm font-semibold text-gray-700">
                Showing <span className="text-gray-900 font-bold">{doctorsList.length}</span> of {doctorsList.length} doctors
              </span>
              
              <div className="relative w-full sm:w-72">
                <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-400">
                  <Search size={16} />
                </span>
                <input
                  type="text"
                  placeholder="Search doctor by name or specialty..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full h-10 rounded-xl border border-gray-200 pl-9 pr-4 text-xs font-semibold text-gray-700 focus:border-[#061E8A] transition outline-none"
                />
              </div>
            </div>

            {/* Availability Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] text-white text-xs font-bold uppercase tracking-wider">
                    <th className="px-6 py-4">Doctor</th>
                    <th className="px-6 py-4">Consultation Room</th>
                    <th className="px-6 py-4">Available Slots</th>
                    <th className="px-6 py-4">Unavailable Slots</th>
                    <th className="px-6 py-4">Next Available</th>
                    <th className="px-6 py-4 text-center">Today's Appts.</th>
                    <th className="px-6 py-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {isLoading ? (
                    <tr>
                      <td colSpan="7" className="px-6 py-20 text-center">
                        <div className="inline-block animate-spin rounded-full h-8 w-8 border-4 border-[#061E8A] border-t-transparent"></div>
                        <p className="mt-2 text-xs font-bold text-gray-500">Loading availability records...</p>
                      </td>
                    </tr>
                  ) : currentDoctors.length > 0 ? (
                    currentDoctors.map((doc, idx) => (
                      <tr key={idx} className="hover:bg-[#F8F9FD] transition">
                        
                        {/* Doctor profile card */}
                        <td className="px-6 py-5">
                          <div className="flex items-center gap-3">
                            <div className="w-12 h-12 rounded-xl bg-gray-100 overflow-hidden border border-gray-100 flex-shrink-0">
                              {doc.profilePic ? (
                                <img src={doc.profilePic} alt={doc.name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-[#D9E2FF]/30 flex items-center justify-center text-[#061E8A]">
                                  <Users size={20} />
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-gray-900 leading-tight">Dr. {doc.name}</span>
                                <CheckCircle size={14} className="text-[#061E8A] fill-[#D9E2FF]/40" />
                              </div>
                              <p className="text-xs font-semibold text-gray-500 mt-0.5">{doc.specialization}</p>
                              <p className="text-[10px] text-gray-400 font-medium">{doc.qualifications}</p>
                            </div>
                          </div>
                        </td>

                        {/* Consultation Room */}
                        <td className="px-6 py-5">
                          <p className="text-sm font-semibold text-gray-700">{doc.roomNumber}</p>
                          <p className="text-xs text-gray-400 font-medium">{doc.wardUnit}</p>
                        </td>

                        {/* Available Slots */}
                        <td className="px-6 py-5">
                          <span className="text-sm font-bold text-emerald-600 block">{doc.availableSlots}</span>
                          <span className="text-[10px] text-gray-400 font-semibold">({doc.availableSlotsRange})</span>
                        </td>

                        {/* Unavailable Slots */}
                        <td className="px-6 py-5">
                          <span className="text-sm font-bold text-red-500 block">{doc.unavailableSlots}</span>
                          <span className="text-[10px] text-gray-400 font-semibold">({doc.unavailableSlotsRange})</span>
                        </td>

                        {/* Next Available Slot */}
                        <td className="px-6 py-5">
                          <span className="text-sm font-bold text-[#061E8A] block">{doc.nextAvailableTime}</span>
                          <span className="text-[10px] text-gray-400 font-semibold">Today</span>
                        </td>

                        {/* Today's Appointments Count */}
                        <td className="px-6 py-5 text-center">
                          <span className="text-sm font-bold text-gray-700">{doc.todaysAppointments}</span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-5 text-right">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => navigate("/receptionist/appointments/new")}
                              disabled={doc.status !== "Available"}
                              className={`h-9 px-4 rounded-xl text-xs font-bold text-white shadow-sm transition cursor-pointer flex items-center justify-center
                                ${doc.status === "Available" 
                                  ? 'bg-[#061E8A] hover:bg-[#051870]' 
                                  : 'bg-gray-300 cursor-not-allowed opacity-50'}`}
                            >
                              Book Now
                            </button>
                            <button
                              onClick={() => openScheduleModal(doc)}
                              className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600 bg-white hover:bg-gray-50 transition cursor-pointer"
                              title="View Weekly Schedule"
                            >
                              <CalendarCheck size={16} />
                            </button>
                            <button
                              onClick={() => handleNotifyPatient(doc)}
                              className="w-9 h-9 rounded-xl border border-gray-200 flex items-center justify-center text-gray-600 bg-white hover:bg-gray-50 transition cursor-pointer"
                              title="Notify Waiting Patients"
                            >
                              <Bell size={16} />
                            </button>
                            <button
                              onClick={() => openNotesModal(doc)}
                              className={`w-9 h-9 rounded-xl border flex items-center justify-center transition cursor-pointer
                                ${doc.notes 
                                  ? 'bg-[#D9E2FF]/30 border-[#061E8A]/30 text-[#061E8A]' 
                                  : 'bg-white border-gray-200 text-gray-600 hover:bg-gray-50'}`}
                              title="Availability Notes"
                            >
                              <Edit size={16} />
                            </button>
                          </div>
                        </td>

                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="7" className="px-6 py-14 text-center text-gray-400 text-sm font-medium italic">
                        No doctors match the current search or filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {totalPages > 1 && (
              <div className="p-4 border-t border-gray-100 flex justify-between items-center bg-white">
                <span className="text-xs text-gray-400">
                  Showing {indexOfFirstItem + 1} to {Math.min(indexOfLastItem, doctorsList.length)} of {doctorsList.length} doctors
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="w-8 h-8 rounded-[6px] border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition bg-white"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentPage(idx + 1)}
                      className={`w-8 h-8 rounded-[6px] border flex items-center justify-center text-sm font-bold transition
                        ${currentPage === idx + 1 
                          ? 'bg-[#061E8A] text-white border-[#061E8A]' 
                          : 'bg-white text-gray-600 border-gray-200 hover:bg-gray-50'}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="w-8 h-8 rounded-[6px] border border-gray-200 flex items-center justify-center text-gray-400 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition bg-white"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Right Column (Sidebar Widgets) */}
        <div className="col-span-12 lg:col-span-4 space-y-6">
          
          {/* Availability Overview Grid */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-4">Availability Overview</h2>
            
            <div className="grid grid-cols-2 gap-4">
              
              {/* Available Doctors Card */}
              <div className="bg-[#E1F7ED] p-4 rounded-2xl flex flex-col justify-between h-[105px] border-l-4 border-emerald-500">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-emerald-800 tracking-wide uppercase">Available Docs</span>
                  <Users size={16} className="text-emerald-700" />
                </div>
                <div>
                  <span className="text-3xl font-extrabold text-emerald-900 block">{stats.availableDoctors}</span>
                  <span className="text-[10px] font-bold text-emerald-600">{stats.availableDoctorsPct}%</span>
                </div>
              </div>

              {/* Fully Booked Card */}
              <div className="bg-[#FFF0E6] p-4 rounded-2xl flex flex-col justify-between h-[105px] border-l-4 border-[#FF7A00]">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-[#FF7A00] tracking-wide uppercase">Fully Booked</span>
                  <CalendarCheck size={16} className="text-[#FF7A00]" />
                </div>
                <div>
                  <span className="text-3xl font-extrabold text-gray-900 block">{stats.fullyBooked}</span>
                  <span className="text-[10px] font-bold text-[#FF7A00]">{stats.fullyBookedPct}%</span>
                </div>
              </div>

              {/* On Leave Card */}
              <div className="bg-[#F3E8FF] p-4 rounded-2xl flex flex-col justify-between h-[105px] border-l-4 border-purple-500">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-purple-800 tracking-wide uppercase">On Leave</span>
                  <Moon size={16} className="text-purple-700" />
                </div>
                <div>
                  <span className="text-3xl font-extrabold text-purple-950 block">{stats.onLeave}</span>
                  <span className="text-[10px] font-bold text-purple-600">{stats.onLeavePct}%</span>
                </div>
              </div>

              {/* Open Slots Card */}
              <div className="bg-[#E0F2FE] p-4 rounded-2xl flex flex-col justify-between h-[105px] border-l-4 border-[#0284C7]">
                <div className="flex justify-between items-start">
                  <span className="text-[10px] font-bold text-[#0284C7] tracking-wide uppercase">Open Slots</span>
                  <Clock size={16} className="text-[#0284C7]" />
                </div>
                <div>
                  <span className="text-3xl font-extrabold text-sky-950 block">{stats.openSlots}</span>
                  <span className="text-[10px] font-bold text-[#0284C7]">Today</span>
                </div>
              </div>

            </div>
          </div>

          {/* Availability Summary */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-4">Availability Summary</h2>
            <div className="space-y-4">
              {[
                { label: "Available", value: stats.availableDoctors, pct: stats.availableDoctorsPct, color: "bg-emerald-500" },
                { label: "Fully Booked", value: stats.fullyBooked, pct: stats.fullyBookedPct, color: "bg-[#FF7A00]" },
                { label: "On Leave", value: stats.onLeave, pct: stats.onLeavePct, color: "bg-purple-500" },
                { label: "Unavailable", value: stats.unavailable, pct: stats.unavailablePct, color: "bg-gray-400" }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className={`w-2.5 h-2.5 rounded-full ${item.color}`} />
                    <span className="text-sm font-semibold text-gray-700">{item.label}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-gray-800">{item.value}</span>
                    <span className="text-xs text-gray-400">({item.pct}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Open Slots by Time */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-4">Open Slots by Time</h2>
            <div className="space-y-4">
              
              {/* Morning */}
              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-gray-700 mb-1">
                  <span>Morning (8AM - 12PM)</span>
                  <span className="font-bold">{stats.openSlotsMorning}</span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full rounded-full" style={{ width: `${Math.min(100, stats.openSlotsMorning * 5)}%` }} />
                </div>
              </div>

              {/* Afternoon */}
              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-gray-700 mb-1">
                  <span>Afternoon (12PM - 6PM)</span>
                  <span className="font-bold">{stats.openSlotsAfternoon}</span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full rounded-full" style={{ width: `${Math.min(100, stats.openSlotsAfternoon * 5)}%` }} />
                </div>
              </div>

              {/* Evening */}
              <div>
                <div className="flex justify-between items-center text-xs font-semibold text-gray-700 mb-1">
                  <span>Evening (6PM - 10PM)</span>
                  <span className="font-bold">{stats.openSlotsEvening}</span>
                </div>
                <div className="w-full bg-gray-100 h-2 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full rounded-full" style={{ width: `${Math.min(100, stats.openSlotsEvening * 5)}%` }} />
                </div>
              </div>

            </div>
          </div>

          {/* Quick Actions Widget */}
          <div className="bg-white rounded-3xl shadow-sm border border-gray-100 p-6">
            <h2 className="text-xs font-bold text-[#061E8A] uppercase tracking-wider mb-4">Quick Actions</h2>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => navigate("/receptionist/appointments/new")}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F9FAFB] hover:bg-[#F0F4FF] transition border border-gray-100 text-gray-700 gap-2 border-none cursor-pointer"
              >
                <CalendarCheck size={20} className="text-[#061E8A]" />
                <span className="text-[10px] font-bold text-center leading-tight">Book Appointment</span>
              </button>
              <button
                onClick={() => {
                  if (doctorsList.length > 0) openScheduleModal(doctorsList[0]);
                }}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F9FAFB] hover:bg-[#F0F4FF] transition border border-gray-100 text-gray-700 gap-2 border-none cursor-pointer"
              >
                <Users size={20} className="text-[#061E8A]" />
                <span className="text-[10px] font-bold text-center leading-tight">View All Schedules</span>
              </button>
              <button
                onClick={() => Swal.fire("Leave Calendar", "Doctor Leave Calendar will be loaded soon.", "info")}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F9FAFB] hover:bg-[#F0F4FF] transition border border-gray-100 text-gray-700 gap-2 border-none cursor-pointer"
              >
                <Calendar size={20} className="text-[#061E8A]" />
                <span className="text-[10px] font-bold text-center leading-tight">Leave Calendar</span>
              </button>
              <button
                onClick={() => window.print()}
                className="flex flex-col items-center justify-center p-4 rounded-2xl bg-[#F9FAFB] hover:bg-[#F0F4FF] transition border border-gray-100 text-gray-700 gap-2 border-none cursor-pointer"
              >
                <FileText size={20} className="text-[#061E8A]" />
                <span className="text-[10px] font-bold text-center leading-tight">Export Report</span>
              </button>
            </div>
          </div>

        </div>

      </div>

      {/* 1. Schedule Config Modal */}
      {isScheduleModalOpen && selectedDoctorForSchedule && doctorScheduleConfig && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl p-6 overflow-hidden">
            <button 
              onClick={() => setIsScheduleModalOpen(false)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition"
            >
              <X size={20} />
            </button>
            
            <h3 className="text-lg font-bold text-gray-900 mb-4">
              Dr. {selectedDoctorForSchedule.name} - Duty Schedule Configuration
            </h3>

            <div className="max-h-[400px] overflow-y-auto pr-2 space-y-4">
              {doctorScheduleConfig.schedule && doctorScheduleConfig.schedule.map((dayItem, idx) => (
                <div key={idx} className="p-4 rounded-2xl border border-gray-100 bg-[#F9FAFB]">
                  <div className="flex justify-between items-center mb-2">
                    <span className="text-sm font-bold text-gray-800">{dayItem.day}</span>
                    <span className={`text-xs font-bold px-2 py-0.5 rounded-md
                      ${dayItem.active && !dayItem.offDuty 
                        ? 'bg-emerald-100 text-emerald-700' 
                        : 'bg-red-100 text-red-600'}`}>
                      {dayItem.active && !dayItem.offDuty ? 'Active Duty' : 'Off Duty'}
                    </span>
                  </div>
                  {dayItem.slots && dayItem.slots.length > 0 ? (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {dayItem.slots.map((s, slotIdx) => (
                        <div key={slotIdx} className="bg-white p-2 rounded-xl border border-gray-100 text-center">
                          <p className="text-xs font-bold text-gray-700">{s.from} - {s.to}</p>
                          <p className="text-[10px] text-gray-400 mt-0.5">Max slots: {s.maxSlots}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-gray-400 italic">No duty slots defined.</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-6 flex justify-end">
              <button 
                onClick={() => setIsScheduleModalOpen(false)} 
                className="h-10 px-6 rounded-xl bg-[#061E8A] text-white text-xs font-bold hover:bg-[#051870] transition"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 2. Notes Modal */}
      {isNotesModalOpen && notesDoc && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm p-4">
          <div className="relative w-full max-w-md bg-white rounded-3xl shadow-2xl p-6 overflow-hidden">
            <button 
              onClick={() => setIsNotesModalOpen(false)} 
              className="absolute top-4 right-4 text-gray-400 hover:text-red-500 transition"
            >
              <X size={20} />
            </button>
            
            <h3 className="text-lg font-bold text-gray-900 mb-2">
              Availability Notes
            </h3>
            <p className="text-xs text-gray-400 mb-4">
              Add custom availability notes or comments for Dr. {notesDoc.name} on {formatDateText(selectedDate)}.
            </p>

            <textarea
              className="w-full h-32 rounded-xl border border-gray-200 p-3 text-sm focus:border-[#061E8A] transition outline-none font-medium text-gray-700"
              placeholder="e.g., Running 15 mins late; attending an emergency ward round..."
              value={tempNotes}
              onChange={(e) => setTempNotes(e.target.value)}
            />

            <div className="mt-6 flex justify-end gap-3">
              <button 
                onClick={() => setIsNotesModalOpen(false)} 
                className="h-10 px-5 rounded-xl border border-gray-200 text-xs font-bold text-gray-600 hover:bg-gray-50 transition"
              >
                Cancel
              </button>
              <button 
                onClick={handleSaveNotes} 
                className="h-10 px-6 rounded-xl bg-[#061E8A] text-white text-xs font-bold hover:bg-[#051870] transition"
              >
                Save Notes
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
}
