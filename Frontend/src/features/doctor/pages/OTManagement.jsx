import React, { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  FileText, 
  Calendar, 
  Clock, 
  User, 
  Plus, 
  Printer, 
  RefreshCw, 
  CheckCircle, 
  AlertTriangle,
  FileSpreadsheet,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import axios from 'axios';
import Swal from '../utils/DoctorSwal';
import { generatePagination } from '../../../utils/pagination.jsx';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { getDoctorPatients } from '../api/patientsApi';

const getAuthHeader = () => {
  try {
    const raw = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
    const session = raw ? JSON.parse(raw) : null;
    return session?.token
      ? { headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' } }
      : { headers: { 'Content-Type': 'application/json' } };
  } catch { return { headers: { 'Content-Type': 'application/json' } }; }
};

const OTManagement = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const [doctor, setDoctor] = useState(null);
  const [patients, setPatients] = useState([]);
  
  // Search / Selection states for Patient ID and Patient Name
  const [patientIdSearch, setPatientIdSearch] = useState('');
  const [patientNameSearch, setPatientNameSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showIdDropdown, setShowIdDropdown] = useState(false);
  const [showNameDropdown, setShowNameDropdown] = useState(false);

  // Form Fields State
  const [procedureType, setProcedureType] = useState('');
  const [priority, setPriority] = useState('Elective'); // 'Elective' or 'Emergency'
  const [scheduledDate, setScheduledDate] = useState('');
  const [startTime, setStartTime] = useState('');
  const [duration, setDuration] = useState('120'); // Est. Duration in minutes
  const [primaryDiagnosis, setPrimaryDiagnosis] = useState('');
  const [preOpInstructions, setPreOpInstructions] = useState('');
  const [selectedTheatre, setSelectedTheatre] = useState('');

  // Lists & Backend Data State
  const [theatres, setTheatres] = useState([]);
  const [allTheatres, setAllTheatres] = useState([]);
  const [logs, setLogs] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);

  // Pagination & Filter states
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;
  const [filterStatus, setFilterStatus] = useState('Scheduled'); // 'Scheduled' or 'Completed'

  // Load Doctor, Patients, and existing Surgeries
  useEffect(() => {
    const fetchDoc = async () => {
      try {
        const data = await getDoctorProfile();
        setDoctor(data);
        if (data) {
          fetchSurgeries(data);
        }
      } catch (err) {
        console.error(err);
      }
    };

    const fetchPatientsList = async () => {
      try {
        const data = await getDoctorPatients(true);
        setPatients(data || []);
      } catch (err) {
        console.error(err);
      }
    };

    const fetchOTRooms = async () => {
      try {
        const response = await axios.get('/api/admin/beds', getAuthHeader());
        const allBeds = response.data || [];
        const otBeds = allBeds.filter(
          bed => bed.departmentCategory?.toLowerCase() === 'surgical & theatre services' ||
                 bed.department_category?.toLowerCase() === 'surgical & theatre services'
        );
        setAllTheatres(otBeds);
      } catch (err) {
        console.error('Error fetching OT rooms:', err);
      }
    };

    fetchDoc();
    fetchPatientsList();
    fetchOTRooms();
  }, []);

  // Fetch available OT Rooms based on scheduledDate, startTime, and duration
  useEffect(() => {
    const fetchAvailableOTRooms = async () => {
      if (!scheduledDate || !startTime || !duration) {
        setTheatres([]);
        setSelectedTheatre('');
        return;
      }

      try {
        setLoadingRooms(true);
        // Calculate End Time (Start Time + Duration in minutes)
        let endTimeStr = startTime;
        try {
          const [hours, minutes] = startTime.split(':').map(Number);
          const totalMinutes = hours * 60 + minutes + Number(duration || 0);
          const endHours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
          const endMinutes = String(totalMinutes % 60).padStart(2, '0');
          endTimeStr = `${endHours}:${endMinutes}`;
        } catch (e) {
          console.error(e);
        }

        const response = await axios.get(
          `/api/admin/surgeries/availability?date=${scheduledDate}&startTime=${startTime}:00&endTime=${endTimeStr}:00`,
          getAuthHeader()
        );
        const avList = response.data || [];
        // Only show rooms where isAvailable is true
        const availableRooms = avList.filter(r => r.available);
        setTheatres(availableRooms);
        setSelectedTheatre(''); // reset to "Select Room" placeholder
      } catch (err) {
        console.error('Error fetching available OT rooms:', err);
      } finally {
        setLoadingRooms(false);
      }
    };

    fetchAvailableOTRooms();
  }, [scheduledDate, startTime, duration]);

  const fetchSurgeries = async (docData) => {
    try {
      const docCode = docData?.doctorId || docData?.doctorCode || `D${String(docData?.id || '001').padStart(3, '0')}`;
      const response = await axios.get(`/api/admin/surgeries?doctorId=${docCode}`, getAuthHeader());
      const allSurgs = response.data || [];
      
      // Sort surgeries by date and time (closest/earliest first)
      allSurgs.sort((a, b) => {
        const dateA = a.surgeryDate || '';
        const timeA = a.startTime || '00:00:00';
        const dateB = b.surgeryDate || '';
        const timeB = b.startTime || '00:00:00';
        
        const cmp = dateA.localeCompare(dateB);
        if (cmp !== 0) return cmp;
        return timeA.localeCompare(timeB);
      });

      // Map to UI logs format
      const formattedLogs = allSurgs.map(s => ({
        id: s.id,
        patientName: s.patientName,
        patientId: s.patientId,
        initials: s.patientName?.split(' ').map(n => n[0]).join('').toUpperCase() || 'PT',
        surgeon: s.doctorName || 'Doctor',
        anesthesiologist: 'Dr. Kovac',
        details: s.procedureName,
        surgeryDate: s.surgeryDate,
        startTime: s.startTime,
        endTime: s.endTime,
        otRoom: s.otRoom || s.ot_room,
        totalDuration: s.totalDuration,
        status: s.status || 'Scheduled',
        statusColor: s.status === 'Completed' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                     s.status === 'Cancelled' ? 'bg-red-100 text-red-700 border-red-200' :
                     s.status === 'In Progress' ? 'bg-amber-100 text-amber-700 border-amber-200' : 
                     'bg-blue-100 text-blue-700 border-blue-200'
      }));
      setLogs(formattedLogs);

    } catch (err) {
      console.error('Error fetching surgeries:', err);
    }
  };

  const handlePatientSelect = (p) => {
    setSelectedPatient(p);
    setPatientIdSearch(p.patientCode || '');
    setPatientNameSearch(p.name || '');
    setShowIdDropdown(false);
    setShowNameDropdown(false);
  };

  // Auto-fill when typing ID fully
  const handlePatientIdChange = (val) => {
    setPatientIdSearch(val);
    const matched = patients.find(p => p.patientCode?.toLowerCase() === val.toLowerCase());
    if (matched) {
      setSelectedPatient(matched);
      setPatientNameSearch(matched.name);
    } else {
      setSelectedPatient(null);
    }
    setShowIdDropdown(true);
  };

  // Auto-fill when typing Name fully
  const handlePatientNameChange = (val) => {
    setPatientNameSearch(val);
    const matched = patients.find(p => p.name?.toLowerCase() === val.toLowerCase());
    if (matched) {
      setSelectedPatient(matched);
      setPatientIdSearch(matched.patientCode);
    } else {
      setSelectedPatient(null);
    }
    setShowNameDropdown(true);
  };

  const handleConfirmSchedule = async (e) => {
    e.preventDefault();
    if (!selectedPatient) {
      Swal.fire('Missing Patient', 'Please select or search for a valid patient first.', 'warning');
      return;
    }
    if (!scheduledDate || !startTime || !procedureType || !selectedTheatre) {
      Swal.fire({
        icon: 'error',
        title: 'Missing Fields',
        text: 'Please ensure Date, Start Time, Procedure Type, and Operating Theatre are filled.'
      });
      return;
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDate = now.getDate();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();

    const [year, month, day] = scheduledDate.split('-').map(Number);
    const [hours, minutes] = startTime.split(':').map(Number);

    const selectedDayOnly = new Date(year, month - 1, day, 0, 0, 0);
    const todayOnly = new Date(currentYear, currentMonth, currentDate, 0, 0, 0);

    if (selectedDayOnly < todayOnly) {
      Swal.fire('Invalid Date', 'Surgery cannot be scheduled for a past date.', 'warning');
      return;
    } else if (selectedDayOnly.getTime() === todayOnly.getTime()) {
      if (hours < currentHours || (hours === currentHours && minutes <= currentMinutes)) {
        Swal.fire('Invalid Time', 'For today, the surgery time must be in the future.', 'warning');
        return;
      }
    }

    // Calculate End Time (Start Time + Est Duration in minutes)
    let endTimeStr = startTime;
    try {
      const [hours, minutes] = startTime.split(':').map(Number);
      const totalMinutes = hours * 60 + minutes + Number(duration || 0);
      const endHours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
      const endMinutes = String(totalMinutes % 60).padStart(2, '0');
      endTimeStr = `${endHours}:${endMinutes}`;
    } catch (e) {
      console.error('Error calculating end time', e);
    }

    const payload = {
      patientId: selectedPatient.patientCode || selectedPatient.id,
      patientName: selectedPatient.name,
      doctorId: doctor?.doctorCode || `D${String(doctor?.id || '001').padStart(3, '0')}`,
      doctorName: doctor?.fullName || 'Doctor',
      procedureName: procedureType,
      casePriority: priority,
      surgeryDate: scheduledDate,
      startTime: startTime + ":00",
      endTime: endTimeStr + ":00",
      primaryDiagnosis: primaryDiagnosis,
      preOpInstructions: preOpInstructions,
      otRoom: selectedTheatre,
      status: 'Scheduled'
    };

    Swal.fire({
      title: 'Confirm Surgical Schedule?',
      text: `Are you sure you want to schedule ${procedureType} for patient ${selectedPatient.name}?`,
      icon: 'question',
      showCancelButton: true,
      confirmButtonColor: '#061E8A',
      confirmButtonText: 'Confirm Schedule'
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          await axios.post('/api/admin/surgeries', payload, getAuthHeader());
          Swal.fire({
            icon: 'success',
            title: 'Scheduled successfully',
            text: 'The surgical room reservation has been confirmed.'
          });

          // Reset form and reload
          setPrimaryDiagnosis('');
          setPreOpInstructions('');
          setPatientIdSearch('');
          setPatientNameSearch('');
          setSelectedPatient(null);
          if (doctor) {
            fetchSurgeries(doctor);
          }
        } catch (err) {
          console.error(err);
          const errorMsg = err?.response?.data?.message || err?.response?.data?.error || 'Failed to submit surgery schedule request.';
          Swal.fire('Error', errorMsg, 'error');
        }
      }
    });
  };

  const handleDiscard = () => {
    Swal.fire({
      title: 'Discard draft?',
      text: 'This will reset the schedule inputs.',
      icon: 'warning',
      showCancelButton: true,
      confirmButtonColor: '#BA1A1A',
      confirmButtonText: 'Discard'
    }).then((result) => {
      if (result.isConfirmed) {
        setProcedureType('');
        setPriority('Elective');
        setScheduledDate('');
        setStartTime('');
        setDuration('120');
        setPrimaryDiagnosis('');
        setPreOpInstructions('');
        setPatientIdSearch('');
        setPatientNameSearch('');
        setSelectedPatient(null);
      }
    });
  };

  // Filter lists for auto-fills
  const filteredPatientsById = patients.filter(p => 
    p.patientCode?.toLowerCase().includes(patientIdSearch.toLowerCase())
  );

  const filteredPatientsByName = patients.filter(p => 
    p.name?.toLowerCase().includes(patientNameSearch.toLowerCase())
  );

  // Pagination computations
  const filteredLogs = logs.filter(log => {
    if (filterStatus === 'Scheduled') {
      return log.status === 'Scheduled' || log.status === 'In Progress';
    } else {
      return log.status === 'Completed';
    }
  });
  
  const sortedFilteredLogs = [...filteredLogs].sort((a, b) => {
    const dateA = a.surgeryDate || '';
    const timeA = a.startTime || '00:00:00';
    const dateB = b.surgeryDate || '';
    const timeB = b.startTime || '00:00:00';
    
    let cmp = dateA.localeCompare(dateB);
    if (cmp === 0) {
      cmp = timeA.localeCompare(timeB);
    }
    return filterStatus === 'Completed' ? -cmp : cmp;
  });

  const totalPages = Math.ceil(sortedFilteredLogs.length / itemsPerPage) || 1;
  const paginatedLogs = sortedFilteredLogs.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  const handlePrevPage = () => {
    setCurrentPage(prev => Math.max(prev - 1, 1));
  };
  const handleNextPage = () => {
    setCurrentPage(prev => Math.min(prev + 1, totalPages));
  };

  const todayDate = new Date().toLocaleDateString('en-CA');
  const currentTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="flex flex-col gap-6 max-w-7xl mx-auto p-2">
      
      {/* ================= TOP HEADER ================= */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Operation Theatre Management
          </h1>
          <p className="text-gray-400 mt-1 text-[13px] font-medium">
            Schedule procedures, manage theatre occupancy, and track surgical outcomes.
          </p>
        </div>
      </div>

      {/* ================= MIDDLE GRID ================= */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        
        {/* LEFT COLUMN: FORM (8/12 width) */}
        <form onSubmit={handleConfirmSchedule} className="lg:col-span-8 bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-6">
          <div className="flex items-center gap-2.5 pb-2 border-b border-gray-100">
            <div className="w-8 h-8 rounded-lg bg-blue-50 text-[#061E8A] flex items-center justify-center">
              <Calendar size={16} />
            </div>
            <h2 className="text-base font-extrabold text-gray-900 tracking-tight">New Surgical Schedule</h2>
          </div>

          <div className="flex flex-col gap-5">
            {/* ROW 1: 2 different text boxes in the same row for ID and Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Patient ID Search Box */}
              <div className="flex flex-col gap-1.5 relative">
                <label className="text-[12.5px] font-bold text-gray-700">Patient ID *</label>
                <input 
                  type="text" 
                  value={patientIdSearch}
                  onChange={(e) => handlePatientIdChange(e.target.value)}
                  onFocus={() => setShowIdDropdown(true)}
                  placeholder="Type ID to search..."
                  className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                />
                {showIdDropdown && patientIdSearch.trim() && (
                  <div className="absolute top-16 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-48 overflow-y-auto">
                    {filteredPatientsById.length > 0 ? (
                      filteredPatientsById.map(p => (
                        <div 
                          key={p.id} 
                          onClick={() => handlePatientSelect(p)}
                          className="px-4 py-2.5 hover:bg-gray-50 text-[13px] cursor-pointer border-b border-gray-100 last:border-0 flex justify-between"
                        >
                          <span className="font-bold text-[#061E8A]">{p.patientCode}</span>
                          <span className="text-gray-400 font-semibold">{p.name}</span>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-xs text-gray-400 italic">No patients found.</div>
                    )}
                  </div>
                )}
              </div>

              {/* Patient Name Search Box */}
              <div className="flex flex-col gap-1.5 relative">
                <label className="text-[12.5px] font-bold text-gray-700">Patient Name *</label>
                <input 
                  type="text" 
                  value={patientNameSearch}
                  onChange={(e) => handlePatientNameChange(e.target.value)}
                  onFocus={() => setShowNameDropdown(true)}
                  placeholder="Type Name to search..."
                  className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                />
                {showNameDropdown && patientNameSearch.trim() && (
                  <div className="absolute top-16 left-0 right-0 bg-white border border-gray-200 rounded-xl shadow-lg z-50 max-h-48 overflow-y-auto">
                    {filteredPatientsByName.length > 0 ? (
                      filteredPatientsByName.map(p => (
                        <div 
                          key={p.id} 
                          onClick={() => handlePatientSelect(p)}
                          className="px-4 py-2.5 hover:bg-gray-50 text-[13px] cursor-pointer border-b border-gray-100 last:border-0 flex justify-between"
                        >
                          <span className="font-bold text-gray-800">{p.name}</span>
                          <span className="text-gray-400 font-semibold">{p.patientCode}</span>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-xs text-gray-400 italic">No patients found.</div>
                    )}
                  </div>
                )}
              </div>
            </div>

            {/* ROW 2: Entirely Procedure Type */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-bold text-gray-700">Procedure Type *</label>
              <input 
                type="text" 
                value={procedureType} 
                onChange={(e) => setProcedureType(e.target.value)}
                className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                placeholder="e.g. Laparoscopic Cholecystectomy"
              />
            </div>

            {/* ROW 3: Case Priority, Scheduled Date, Start Time, Est Duration */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              {/* Case Priority */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-bold text-gray-700">Case Priority *</label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-gray-200 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]/30 cursor-pointer"
                >
                  <option>Elective</option>
                  <option>Emergency</option>
                </select>
              </div>

              {/* Scheduled Date */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-bold text-gray-700">Scheduled Date *</label>
                <input 
                  type="date"
                  min={todayDate}
                  value={scheduledDate}
                  onChange={(e) => setScheduledDate(e.target.value)}
                  className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                />
              </div>

              {/* Start Time */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-bold text-gray-700">Start Time *</label>
                <input 
                  type="time" 
                  min={scheduledDate === todayDate ? currentTime : undefined}
                  value={startTime}
                  onChange={(e) => setStartTime(e.target.value)}
                  className="h-10 px-3.5 rounded-xl border border-gray-200 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                />
              </div>

              {/* Est Duration */}
              <div className="flex flex-col gap-1.5">
                <label className="text-[12.5px] font-bold text-gray-700">Est. Duration *</label>
                <div className="relative">
                  <input 
                    type="number" 
                    value={duration} 
                    onChange={(e) => setDuration(e.target.value)}
                    className="h-10 w-full pl-3.5 pr-10 rounded-xl border border-gray-200 text-[13px] text-gray-800 outline-none focus:ring-1 focus:ring-[#061E8A]/30"
                  />
                  <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">min</span>
                </div>
              </div>
            </div>

            {/* ROW 5: Operating Theatre Room selection */}
            <div className="flex flex-col gap-1.5">
              <label className="text-[12.5px] font-bold text-gray-700">Operation Theatre Room *</label>
              {loadingRooms ? (
                <div className="text-xs text-gray-400 italic">Checking active scheduling conflicts...</div>
              ) : (
                <select
                  value={selectedTheatre}
                  onChange={(e) => setSelectedTheatre(e.target.value)}
                  className="h-10 px-3 rounded-xl border border-gray-200 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]/30 cursor-pointer"
                >
                  {scheduledDate && startTime && duration && theatres.length === 0 ? (
                    <option value="">No available rooms in the time</option>
                  ) : (
                    <>
                      <option value="">Select Room</option>
                      {theatres.map(room => (
                        <option key={room.bedId} value={room.otRoom}>
                          {room.otRoom}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              )}
            </div>
          </div>

          {/* Pre-operative Clinical Notes */}
          <div className="bg-[#F8F9FC] border border-gray-200/60 rounded-2xl p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2 text-[#061E8A]">
              <FileText size={16} />
              <span className="text-[13px] font-extrabold">Pre-operative Clinical Notes</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-gray-500">Primary Diagnosis</label>
                <textarea 
                  value={primaryDiagnosis}
                  onChange={(e) => setPrimaryDiagnosis(e.target.value)}
                  placeholder="Enter patient diagnosis and clinical justification..."
                  className="h-24 p-3 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30 resize-none"
                />
              </div>
              
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-gray-500">Pre-Op Instructions</label>
                <textarea 
                  value={preOpInstructions}
                  onChange={(e) => setPreOpInstructions(e.target.value)}
                  placeholder="Anesthesia requirements, fasting instructions, etc..."
                  className="h-24 p-3 rounded-xl border border-gray-200 bg-white text-[12.5px] text-gray-800 placeholder-gray-400 outline-none focus:ring-1 focus:ring-[#061E8A]/30 resize-none"
                />
              </div>
            </div>
          </div>

          {/* Form Actions */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button 
              type="button" 
              onClick={handleDiscard}
              className="px-5 py-2.5 rounded-xl border border-gray-200 text-gray-500 hover:text-gray-700 hover:bg-gray-55 font-bold text-[13px] transition-all cursor-pointer outline-none bg-transparent"
            >
              Discard Draft
            </button>
            <button 
              type="submit" 
              className="px-5 py-2.5 rounded-xl bg-[#061E8A] hover:bg-[#0c2bb3] text-white font-bold text-[13px] transition-all shadow-md cursor-pointer outline-none"
            >
              Confirm Schedule
            </button>
          </div>
        </form>

        {/* RIGHT COLUMN: OPERATION THEATRES (4/12 width) */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Operation Theatres Card */}
          <div className="bg-white rounded-3xl p-6 border border-gray-200 shadow-sm flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-extrabold text-[#061E8A] tracking-tight">Operation Theatres</h3>
              <FileSpreadsheet size={16} className="text-gray-400" />
            </div>

            <div className="flex flex-col gap-3 h-[385px] overflow-y-auto pr-1">
              {allTheatres.map(room => (
                <div key={room.id} className="flex items-center justify-between p-3.5 bg-gray-50/50 hover:bg-gray-50 border border-gray-100 rounded-2xl transition-all">
                  <span className="text-[13px] font-bold text-gray-800">OT Room {room.bedNumber}</span>
                  <span className="text-[9.5px] font-extrabold uppercase px-2.5 py-1 rounded-lg border tracking-wider bg-gray-100 text-gray-700 border-gray-200">
                    Room
                  </span>
                </div>
              ))}
            </div>
          </div>

        </div>

      </div>

      {/* ================= BOTTOM SECTION: LOGS ================= */}
      <div className="flex flex-col gap-1.5 mt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-[17px] font-extrabold text-gray-900 tracking-tight">Surgery Schedule</h2>
          <div className="flex bg-gray-100 p-1 rounded-xl shadow-inner">
            <button
              type="button"
              onClick={() => { setFilterStatus('Scheduled'); setCurrentPage(1); }}
              className={`px-4 py-1.5 text-[12px] font-bold rounded-lg transition-all ${
                filterStatus === 'Scheduled' 
                  ? 'bg-white text-[#061E8A] shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Scheduled
            </button>
            <button
              type="button"
              onClick={() => { setFilterStatus('Completed'); setCurrentPage(1); }}
              className={`px-4 py-1.5 text-[12px] font-bold rounded-lg transition-all ${
                filterStatus === 'Completed' 
                  ? 'bg-white text-[#061E8A] shadow-sm' 
                  : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              Completed
            </button>
          </div>
        </div>

        {/* EXACT COMPONENT DESIGN TO MATCH ActivePatientRoster TABLE */}
        <div className="bg-white rounded-[1.25rem] border border-gray-200 shadow-sm overflow-hidden flex flex-col mt-2">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#061E8A] text-white text-[11px] font-bold uppercase tracking-wider">
                  <th className="py-4 px-6 font-semibold">Patient Identity</th>
                  <th className="py-4 px-6 font-semibold">Status</th>
                  <th className="py-4 px-6 font-semibold">Procedure Details</th>
                  <th className="py-4 px-6 font-semibold">Scheduled Time</th>
                  <th className="py-4 px-6 font-semibold">OT Room</th>
                  <th className="py-4 px-6 font-semibold">
                    {filterStatus === 'Completed' ? 'Total Duration' : 'Estimate Time'}
                  </th>
                </tr>
              </thead>
              
              <tbody className="divide-y divide-gray-100">
                {paginatedLogs.length > 0 ? (
                  paginatedLogs.map((log) => (
                    <tr 
                      key={log.id} 
                      onClick={() => navigate(`/doctor/patients/${log.patientId}`)}
                      className="text-[13px] text-gray-600 hover:bg-gray-50/50 transition-colors cursor-pointer"
                    >
                      {/* Patient Details */}
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-9 h-9 rounded-full flex items-center justify-center font-bold text-[12.5px] shrink-0 bg-[#EAF6FF] text-[#061E8A]">
                            {log.initials}
                          </div>
                          <div>
                            <div className="font-extrabold text-gray-900 text-[13.5px] leading-tight">{log.patientName}</div>
                            <div className="text-[11px] text-gray-400 font-medium mt-0.5">ID: #{log.patientId}</div>
                          </div>
                        </div>
                      </td>

                      {/* Status / Urgency */}
                      <td className="py-4 px-6">
                        <span className={`text-[9.5px] font-extrabold uppercase px-2.5 py-1 rounded-lg border tracking-wider ${
                          log.status === 'Completed' ? 'bg-emerald-100 text-emerald-700 border-emerald-200' :
                          log.status === 'Cancelled' ? 'bg-red-100 text-red-700 border-red-200' :
                          log.status === 'In Progress' ? 'bg-amber-100 text-amber-700 border-amber-200' : 
                          'bg-blue-100 text-blue-700 border-[#061E8A]/20'
                        }`}>
                          {log.status}
                        </span>
                      </td>

                      {/* Primary Condition / details */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-gray-900 text-[13.5px] leading-tight">{log.details}</div>
                      </td>

                      {/* Scheduled Time */}
                      <td className="py-4 px-6">
                        <div className="font-bold text-gray-900 text-[13px] leading-tight">
                          {log.surgeryDate}
                        </div>
                        <div className="text-gray-500 text-[11.5px] mt-0.5 font-semibold">
                          {log.startTime?.substring(0, 5)} - {log.endTime?.substring(0, 5)}
                        </div>
                      </td>

                      {/* OT Room */}
                      <td className="py-4 px-6">
                        <span className="font-bold text-gray-800 text-[13px]">{log.otRoom || log.ot_room || 'N/A'}</span>
                      </td>

                      {/* Duration / Estimate */}
                      <td className="py-4 px-6">
                        <span className="font-bold text-gray-800 text-[13px]">
                          {filterStatus === 'Completed' 
                            ? (log.totalDuration || '-') 
                            : (() => {
                                if (!log.startTime || !log.endTime) return '-';
                                const parseMins = (t) => {
                                  const p = t.split(':');
                                  return parseInt(p[0]||0, 10) * 60 + parseInt(p[1]||0, 10);
                                };
                                const s = parseMins(log.startTime);
                                const e = parseMins(log.endTime);
                                if (e >= s) {
                                  const diff = e - s;
                                  const h = Math.floor(diff / 60);
                                  const m = diff % 60;
                                  if (h > 0) return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:00`;
                                  return `${String(m).padStart(2, '0')}:00`;
                                }
                                return '-';
                              })()}
                        </span>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td colSpan="6" className="text-center py-12 text-gray-400 italic">
                      No surgeries match the scheduled filter criteria.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* ================= TABLE FOOTER & PAGINATION ================= */}
          <div className="p-4 border-t border-gray-150 bg-[#FCFCFD] flex items-center justify-between">
            <div className="text-[12.5px] text-gray-400 font-bold">
              Showing {filteredLogs.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to {Math.min(currentPage * itemsPerPage, filteredLogs.length)} of {filteredLogs.length} surgeries
            </div>

            <div className="flex items-center gap-1.5">
              <button 
                type="button"
                onClick={handlePrevPage}
                disabled={currentPage === 1}
                className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer bg-transparent"
              >
                <ChevronLeft size={16} />
              </button>
              
              {generatePagination(currentPage, totalPages).map((page, idx) => {
                if (page === '...') {
                  return (
                    <span key={`dots-${idx}`} className="w-7 h-7 flex items-center justify-center text-gray-400 text-[12px] font-bold">
                      ...
                    </span>
                  );
                }
                return (
                  <button
                    type="button"
                    key={`page-${page}`}
                    onClick={() => setCurrentPage(page)}
                    className={`w-7 h-7 rounded-lg text-[12px] font-bold transition-colors outline-none cursor-pointer
                      ${currentPage === page 
                        ? 'bg-white border-2 border-[#061E8A] text-[#061E8A] shadow-sm' 
                        : 'border border-gray-200 text-gray-600 hover:bg-gray-50 bg-white'}`}
                  >
                    {page}
                  </button>
                );
              })}

              <button 
                type="button"
                onClick={handleNextPage}
                disabled={currentPage === totalPages}
                className="w-7 h-7 rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50 disabled:opacity-50 flex items-center justify-center transition-colors outline-none cursor-pointer bg-transparent"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>

      </div>

    </div>
  );
};

export default OTManagement;


