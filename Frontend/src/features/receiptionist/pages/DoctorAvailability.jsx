import React, { useState, useEffect } from "react";
import { 
  Calendar, RefreshCw, Search, Users, Clock, Moon, 
  ChevronLeft, ChevronRight, Bell, FileText, CalendarCheck, 
  MapPin, CheckCircle, HelpCircle, Edit, Save, X, BarChart2,
  User, Info, ChevronDown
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
  const [location, setLocation] = useState("");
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
    setLocation("");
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
      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-[12px] text-gray-500 mb-2 font-['Inter',sans-serif] font-medium">
        <span className="cursor-pointer hover:text-[#061E8A]" onClick={() => navigate("/receptionist/appointments")}>Appointment Scheduling</span>
        <span className="text-gray-300 mx-1">›</span>
        <span className="text-gray-400">Doctor Availability</span>
      </div>
      
      {/* Header Section */}
      <div className="flex justify-between items-start mb-8">
        <div>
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
      <div className="flex flex-col lg:flex-row gap-8">
        
        {/* Left Column (Filters and Table) */}
        <div className="flex-1 min-w-0 space-y-6">
          
          {/* Filters Card */}
          <div className="bg-white rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E2E8F0] p-6 mb-6">
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-6">
              
              {/* Department */}
              <div>
                <label className="block text-[11px] font-bold text-[#64748B] tracking-[0.55px] uppercase leading-[16.5px] mb-2 font-['Inter',sans-serif]">Department</label>
                <div className="relative">
                  <select
                    value={selectedDept}
                    onChange={(e) => setSelectedDept(e.target.value)}
                    className="w-full h-[42px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-3 pr-10 text-[14px] font-normal leading-[20px] text-[#1E293B] focus:border-[#061E8A] transition outline-none cursor-pointer font-['Inter',sans-serif] appearance-none"
                  >
                    {departments.map((dept, idx) => (
                      <option key={idx} value={dept}>{dept}</option>
                    ))}
                  </select>
                  <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-[#64748B]">
                    <ChevronDown size={16} />
                  </span>
                </div>
              </div>

              {/* Date */}
              <div>
                <label className="block text-[11px] font-bold text-[#64748B] tracking-[0.55px] uppercase leading-[16.5px] mb-2 font-['Inter',sans-serif]">Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[14px] font-normal leading-[20px] text-[#1E293B] focus:border-[#061E8A] transition outline-none cursor-pointer font-['Inter',sans-serif]"
                />
              </div>

              {/* Specialization */}
              <div>
                <label className="block text-[11px] font-bold text-[#64748B] tracking-[0.55px] uppercase leading-[16.5px] mb-2 font-['Inter',sans-serif]">Specialization</label>
                <div className="relative">
                  <select
                    value={selectedSpec}
                    onChange={(e) => setSelectedSpec(e.target.value)}
                    className="w-full h-[42px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] pl-3 pr-10 text-[14px] font-normal leading-[20px] text-[#1E293B] focus:border-[#061E8A] transition outline-none cursor-pointer font-['Inter',sans-serif] appearance-none"
                  >
                    {specializations.map((spec, idx) => (
                      <option key={idx} value={spec}>{spec}</option>
                    ))}
                  </select>
                  <span className="absolute inset-y-0 right-4 flex items-center pointer-events-none text-[#64748B]">
                    <ChevronDown size={16} />
                  </span>
                </div>
              </div>

              {/* Branch / Location */}
              <div>
                <label className="block text-[11px] font-bold text-[#64748B] tracking-[0.55px] uppercase leading-[16.5px] mb-2 font-['Inter',sans-serif]">Branch / Location</label>
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full h-[42px] rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] px-3 text-[14px] font-normal leading-[20px] text-[#1E293B] focus:border-[#061E8A] transition outline-none font-['Inter',sans-serif]"
                  placeholder="Location"
                />
              </div>

            </div>

            <div className="flex justify-end gap-3">
              <button
                onClick={handleApplyFilters}
                className="h-[50px] px-8 rounded-lg bg-[#061E8A] text-[14px] font-semibold text-white leading-5 transition cursor-pointer hover:opacity-90 font-['Inter',sans-serif]"
              >
                Apply Filters
              </button>
              <button
                onClick={handleClearFilters}
                className="h-[50px] px-8 rounded-lg border border-[#E2E8F0] bg-white text-[14px] font-semibold text-[#334155] leading-5 transition cursor-pointer hover:bg-gray-50 font-['Inter',sans-serif]"
              >
                Clear
              </button>
            </div>
          </div>

          {/* Table Header Controls */}
          <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-4">
            <span className="text-sm font-medium text-slate-500 font-['Inter',sans-serif]">
              Showing <span className="text-slate-950 font-bold">{doctorsList.length} of {doctorsList.length}</span> doctors
            </span>
            
            <div className="relative w-[288px]">
              <input
                type="text"
                placeholder="Search doctor by name or specialty..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-[34px] rounded-lg border border-[#E2E8F0] bg-white pl-3 pr-10 text-[12px] font-normal text-[#1E293B] placeholder-[#6B7280] shadow-[0_1px_2px_rgba(0,0,0,0.05)] focus:border-[#061E8A] transition outline-none font-['Inter',sans-serif]"
              />
              <span className="absolute inset-y-0 right-0 pr-3 flex items-center pointer-events-none text-slate-400">
                <Search size={16} />
              </span>
            </div>
          </div>

          {/* Doctors List Card */}
          <div className="bg-white rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E2E8F0] overflow-hidden">
            
            {/* Availability Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#061E8A] border-b border-[#E2E8F0] text-white text-[11px] font-bold uppercase tracking-wider font-['Inter',sans-serif] h-[58px]">
                    <th className="px-6 py-3">Doctor</th>
                    <th className="px-6 py-3">Consultation Room</th>
                    <th className="px-6 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#22C55E]" />
                        <span>Available Slots</span>
                      </div>
                    </th>
                    <th className="px-6 py-3 text-center">
                      <div className="flex items-center justify-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#EF4444]" />
                        <span>Unavailable Slots</span>
                      </div>
                    </th>
                    <th className="px-6 py-3 text-center">Next Available</th>
                    <th className="px-6 py-3 text-center">Today's Appts.</th>
                    <th className="px-6 py-3 text-right">Actions</th>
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
                            <div className="w-12 h-12 rounded-full bg-gray-100 overflow-hidden border border-gray-100 flex-shrink-0">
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
                                <span className="text-sm font-bold text-[#061E8A] leading-[20px] font-['Inter',sans-serif]">Dr. {doc.name}</span>
                                <CheckCircle className="w-[9.2px] h-[9.2px] text-[#061E8A] flex-shrink-0" />
                              </div>
                              <p className="text-[11px] font-medium text-[#64748B] leading-[16.5px] mt-0.5 font-['Inter',sans-serif]">{doc.specialization}</p>
                              <p className="text-[10px] font-normal text-[#94A3B8] leading-[15px] mt-0.5 font-['Inter',sans-serif]">{doc.qualifications}</p>
                            </div>
                          </div>
                        </td>

                        {/* Consultation Room */}
                        <td className="px-6 py-5">
                          <p className="text-[12px] font-semibold text-[#334155] leading-[16px] font-['Inter',sans-serif]">{doc.roomNumber}</p>
                          <div className="flex items-center gap-1 mt-0.5">
                            <MapPin className="w-3 h-3 text-[#64748B] flex-shrink-0" />
                            <span className="text-[10px] font-normal text-[#64748B] leading-[15px] font-['Inter',sans-serif]">{doc.wardUnit}</span>
                          </div>
                        </td>

                        {/* Available Slots */}
                        <td className="px-6 py-5 text-center">
                          <span className="text-[18px] font-bold text-[#16A34A] leading-[28px] block font-['Inter',sans-serif]">{doc.availableSlots}</span>
                          {Number(doc.availableSlots) > 0 && doc.availableSlotsRange && (
                            <span className="text-[9px] font-medium text-[#94A3B8] leading-[13.5px] block font-['Inter',sans-serif] whitespace-nowrap">({doc.availableSlotsRange})</span>
                          )}
                        </td>

                        {/* Unavailable Slots */}
                        <td className="px-6 py-5 text-center">
                          <span className="text-[18px] font-bold text-[#EF4444] leading-[28px] block font-['Inter',sans-serif]">{doc.unavailableSlots}</span>
                          {Number(doc.unavailableSlots) > 0 && doc.unavailableSlotsRange && (
                            <span className="text-[9px] font-medium text-[#94A3B8] leading-[13.5px] block font-['Inter',sans-serif] whitespace-nowrap">({doc.unavailableSlotsRange})</span>
                          )}
                        </td>

                        {/* Next Available Slot */}
                        <td className="px-6 py-5 text-center">
                          <span className="text-[12px] font-bold text-[#061E8A] leading-[16px] block font-['Inter',sans-serif]">{doc.nextAvailableTime}</span>
                          <span className="text-[10px] font-normal text-[#94A3B8] leading-[15px] block font-['Inter',sans-serif]">{doc.nextAvailableDate || "Today"}</span>
                        </td>

                        {/* Today's Appointments Count */}
                        <td className="px-6 py-5 text-center">
                          <span className="text-[18px] font-bold text-[#334155] leading-[28px] block font-['Inter',sans-serif]">{doc.todaysAppointments}</span>
                        </td>

                        {/* Actions */}
                        <td className="px-6 py-5 text-right">
                          <div className="flex flex-col gap-1.5 items-end justify-center">
                            <button
                              onClick={() => navigate("/receptionist/appointments/new")}
                              disabled={doc.status !== "Available"}
                              className={`w-[112px] h-[27px] rounded text-[10px] font-bold text-white shadow-sm transition cursor-pointer flex items-center justify-center
                                ${doc.status === "Available" 
                                  ? 'bg-[#061E8A] hover:bg-[#051870]' 
                                  : 'bg-gray-300 cursor-not-allowed opacity-50'}`}
                            >
                              Book Now
                            </button>
                            <button
                              onClick={() => openScheduleModal(doc)}
                              className="w-[112px] h-[25px] rounded border border-[#BFDBFE] bg-white text-[#061E8A] hover:bg-gray-50 flex items-center justify-start pl-[14px] gap-[6px] transition cursor-pointer text-[10px] font-bold leading-[15px] font-['Inter',sans-serif] whitespace-nowrap"
                            >
                              <CalendarCheck size={12} className="text-[#061E8A] flex-shrink-0" />
                              <span>View Schedule</span>
                            </button>
                            <button
                              onClick={() => handleNotifyPatient(doc)}
                              className="w-[112px] h-[25px] rounded border border-[#BFDBFE] bg-white text-[#061E8A] hover:bg-gray-50 flex items-center justify-start pl-[14px] gap-[6px] transition cursor-pointer text-[10px] font-bold leading-[15px] font-['Inter',sans-serif]"
                            >
                              <Bell size={12} className="text-[#061E8A] flex-shrink-0" />
                              <span>Notify Patient</span>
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
            {doctorsList.length > 0 && (
              <div className="py-4 px-6 border-t border-[#E2E8F0] flex justify-between items-center bg-[#F8FAFC] h-[65px]">
                <span className="text-xs text-[#64748B] font-['Inter',sans-serif] leading-4">
                  Showing <span className="font-bold">{indexOfFirstItem + 1} to {Math.min(indexOfLastItem, doctorsList.length)}</span> of {doctorsList.length} doctors
                </span>
                <div className="flex gap-1">
                  <button
                    onClick={() => setCurrentPage(prev => Math.max(prev - 1, 1))}
                    disabled={currentPage === 1}
                    className="w-8 h-8 rounded border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition bg-white"
                  >
                    <ChevronLeft size={16} />
                  </button>
                  {Array.from({ length: totalPages }).map((_, idx) => (
                    <button
                      key={idx}
                      onClick={() => setCurrentPage(idx + 1)}
                      className={`w-8 h-8 rounded border flex items-center justify-center text-xs transition
                        ${currentPage === idx + 1 
                          ? 'bg-[#061E8A] text-white border-[#061E8A] font-bold' 
                          : 'bg-white text-[#64748B] border-[#E2E8F0] hover:bg-gray-50 font-normal'}`}
                    >
                      {idx + 1}
                    </button>
                  ))}
                  <button
                    onClick={() => setCurrentPage(prev => Math.min(prev + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="w-8 h-8 rounded border border-[#E2E8F0] flex items-center justify-center text-[#64748B] hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition bg-white"
                  >
                    <ChevronRight size={16} />
                  </button>
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Right Column (Sidebar Widgets) */}
        <div className="w-full lg:w-[270px] flex-shrink-0 space-y-6">
          
          {/* Availability Overview Grid */}
          <div className="bg-white rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E2E8F0] p-4 w-full">
            <div className="flex justify-between items-center mb-4">
              <h2 className="text-[15px] font-bold text-[#0f172a] font-['Inter',sans-serif]">Availability Overview</h2>
              <Info size={16} className="text-[#64748B]" />
            </div>
            
            <div className="grid grid-cols-2 gap-2">
              
              {/* Available Doctors Card */}
              <div className="bg-[#F8FAFC]/50 border border-[#F1F5F9] p-2 rounded-lg flex flex-col justify-between h-[106px] w-full">
                <div className="flex justify-between items-start">
                  <span className="text-2xl font-bold text-[#16A34A] leading-8 font-['Inter',sans-serif]">
                    {stats.availableDoctors}
                  </span>
                  <Users size={16} className="text-[#16A34A]" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-[#64748B] tracking-[0.25px] uppercase leading-[11px] font-['Inter',sans-serif]">
                    AVAILABLE DOCTORS
                  </span>
                  <span className="text-[9px] font-bold text-[#16A34A] leading-[13px] font-['Inter',sans-serif]">
                    {stats.availableDoctorsPct}%
                  </span>
                </div>
              </div>

              {/* Fully Booked Card */}
              <div className="bg-[#F8FAFC]/50 border border-[#F1F5F9] p-2 rounded-lg flex flex-col justify-between h-[106px] w-full">
                <div className="flex justify-between items-start">
                  <span className="text-2xl font-bold text-[#FB923C] leading-8 font-['Inter',sans-serif]">
                    {stats.fullyBooked}
                  </span>
                  <CalendarCheck size={16} className="text-[#FB923C]" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-[#64748B] tracking-[0.25px] uppercase leading-[11px] font-['Inter',sans-serif]">
                    FULLY BOOKED
                  </span>
                  <span className="text-[9px] font-bold text-[#FB923C] leading-[13px] font-['Inter',sans-serif]">
                    {stats.fullyBookedPct}%
                  </span>
                </div>
              </div>

              {/* On Leave Card */}
              <div className="bg-[#F8FAFC]/50 border border-[#F1F5F9] p-2 rounded-lg flex flex-col justify-between h-[106px] w-full">
                <div className="flex justify-between items-start">
                  <span className="text-2xl font-bold text-[#9333EA] leading-8 font-['Inter',sans-serif]">
                    {stats.onLeave}
                  </span>
                  <User size={16} className="text-[#9333EA]" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-[#64748B] tracking-[0.25px] uppercase leading-[11px] font-['Inter',sans-serif]">
                    ON LEAVE
                  </span>
                  <span className="text-[9px] font-bold text-[#9333EA] leading-[13px] font-['Inter',sans-serif]">
                    {stats.onLeavePct}%
                  </span>
                </div>
              </div>

              {/* Open Slots Card */}
              <div className="bg-[#F8FAFC]/50 border border-[#F1F5F9] p-2 rounded-lg flex flex-col justify-between h-[106px] w-full">
                <div className="flex justify-between items-start">
                  <span className="text-2xl font-bold text-[#061E8A] leading-8 font-['Inter',sans-serif]">
                    {stats.openSlots}
                  </span>
                  <Clock size={16} className="text-[#061E8A]" />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[9px] font-bold text-[#64748B] tracking-[0.25px] uppercase leading-[11px] font-['Inter',sans-serif]">
                    OPEN SLOTS
                  </span>
                  <span className="text-[9px] font-bold text-[#061E8A] leading-[13px] font-['Inter',sans-serif]">
                    Today
                  </span>
                </div>
              </div>

            </div>
          </div>

          {/* Availability Summary */}
          <div className="bg-white rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E2E8F0] p-4">
            <h2 className="text-[15px] font-bold text-[#0f172a] mb-4 font-['Inter',sans-serif]">Availability Summary</h2>
            <div className="space-y-2">
              {[
                { label: "Available", value: stats.availableDoctors, pct: stats.availableDoctorsPct, color: "bg-[#22C55E]" },
                { label: "Fully Booked", value: stats.fullyBooked, pct: stats.fullyBookedPct, color: "bg-[#FB923C]" },
                { label: "On Leave", value: stats.onLeave, pct: stats.onLeavePct, color: "bg-[#9333EA]" },
                { label: "Unavailable", value: stats.unavailable, pct: stats.unavailablePct, color: "bg-[#CBD5E1]" }
              ].map((item, idx) => (
                <div key={idx} className="flex items-center justify-between h-[30px]">
                  <div className="flex items-center gap-2">
                    <div className={`w-2 h-2 rounded-full ${item.color}`} />
                    <span className="text-[10px] font-medium text-[#64748B]">{item.label}</span>
                  </div>
                  <div className="flex flex-col items-end text-right leading-[15px]">
                    <span className="text-[10px] font-bold text-[#334155]">{item.value}</span>
                    <span className="text-[10px] font-bold text-[#334155]">({item.pct}%)</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Open Slots by Time */}
          <div className="bg-white rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E2E8F0] p-4">
            <h2 className="text-[15px] font-bold text-[#0f172a] mb-4 font-['Inter',sans-serif]">Open Slots by Time</h2>
            <div className="space-y-4">
              
              {/* Morning */}
              <div>
                <div className="flex justify-between items-center text-[10px] font-medium text-[#64748B] mb-1">
                  <span>Morning (6AM - 12PM)</span>
                  <span className="text-[14px] font-bold text-[#061E8A]">{stats.openSlotsMorning}</span>
                </div>
                <div className="w-full bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full rounded-full" style={{ width: `${Math.min(100, (stats.openSlotsMorning * 100) / 15)}%` }} />
                </div>
              </div>

              {/* Afternoon */}
              <div>
                <div className="flex justify-between items-center text-[10px] font-medium text-[#64748B] mb-1">
                  <span>Afternoon (12PM - 6PM)</span>
                  <span className="text-[14px] font-bold text-[#061E8A]">{stats.openSlotsAfternoon}</span>
                </div>
                <div className="w-full bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full rounded-full" style={{ width: `${Math.min(100, (stats.openSlotsAfternoon * 100) / 15)}%` }} />
                </div>
              </div>

              {/* Evening */}
              <div>
                <div className="flex justify-between items-center text-[10px] font-medium text-[#64748B] mb-1">
                  <span>Evening (6PM - 10PM)</span>
                  <span className="text-[14px] font-bold text-[#061E8A]">{stats.openSlotsEvening}</span>
                </div>
                <div className="w-full bg-[#F1F5F9] h-2 rounded-full overflow-hidden">
                  <div className="bg-[#061E8A] h-full rounded-full" style={{ width: `${Math.min(100, (stats.openSlotsEvening * 100) / 15)}%` }} />
                </div>
              </div>

              {/* Scale */}
              <div className="flex justify-between text-[#94A3B8] text-[9px] font-bold mt-2 px-1">
                <span>0</span>
                <span>5</span>
                <span>10</span>
                <span>15</span>
              </div>

            </div>
          </div>

          {/* Quick Actions Widget */}
          <div className="bg-white rounded-xl shadow-[0_1px_2px_rgba(0,0,0,0.05)] border border-[#E2E8F0] p-4">
            <h2 className="text-[15px] font-bold text-[#0f172a] mb-4 font-['Inter',sans-serif]">Quick Actions</h2>
            <div className="grid grid-cols-4 gap-1">
              <button
                onClick={() => navigate("/receptionist/appointments/new")}
                className="flex flex-col items-center group cursor-pointer border-none bg-transparent"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F0F4FF] group-hover:bg-[#E0E7FF] flex items-center justify-center transition mb-2">
                  <CalendarCheck size={18} className="text-[#061E8A]" />
                </div>
                <span className="text-[9px] font-bold text-gray-700 text-center leading-[11px] tracking-tight">
                  Book<br />Appointment
                </span>
              </button>

              <button
                onClick={() => {
                  if (doctorsList.length > 0) openScheduleModal(doctorsList[0]);
                }}
                className="flex flex-col items-center group cursor-pointer border-none bg-transparent"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F0F4FF] group-hover:bg-[#E0E7FF] flex items-center justify-center transition mb-2">
                  <BarChart2 size={18} className="text-[#061E8A]" />
                </div>
                <span className="text-[9px] font-bold text-gray-700 text-center leading-[11px] tracking-tight">
                  View All<br />Schedules
                </span>
              </button>

              <button
                onClick={() => Swal.fire("Leave Calendar", "Doctor Leave Calendar will be loaded soon.", "info")}
                className="flex flex-col items-center group cursor-pointer border-none bg-transparent"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F0F4FF] group-hover:bg-[#E0E7FF] flex items-center justify-center transition mb-2">
                  <Clock size={18} className="text-[#061E8A]" />
                </div>
                <span className="text-[9px] font-bold text-gray-700 text-center leading-[11px] tracking-tight">
                  Doctor<br />Leave<br />Calendar
                </span>
              </button>

              <button
                onClick={() => window.print()}
                className="flex flex-col items-center group cursor-pointer border-none bg-transparent"
              >
                <div className="w-10 h-10 rounded-xl bg-[#F0F4FF] group-hover:bg-[#E0E7FF] flex items-center justify-center transition mb-2">
                  <FileText size={18} className="text-[#061E8A]" />
                </div>
                <span className="text-[9px] font-bold text-gray-700 text-center leading-[11px] tracking-tight">
                  Export<br />Report
                </span>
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
