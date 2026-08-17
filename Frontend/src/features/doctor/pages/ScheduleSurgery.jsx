import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Clock, Activity, AlertCircle, CheckCircle } from 'lucide-react';
import { getDoctorPatient, getDoctorPatients } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import axios from 'axios';
import Swal from '../utils/DoctorSwal';

const getAuthHeader = () => {
  try {
    const raw = localStorage.getItem('hms_session') || sessionStorage.getItem('hms_session');
    const session = raw ? JSON.parse(raw) : null;
    return session?.token
      ? { headers: { Authorization: `Bearer ${session.token}`, 'Content-Type': 'application/json' } }
      : { headers: { 'Content-Type': 'application/json' } };
  } catch { return { headers: { 'Content-Type': 'application/json' } }; }
};

const ScheduleSurgery = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.fromPath || `/doctor/patients/${id}/consultation`;
  const fromLabel = location.state?.fromLabel || 'Consultation';

  const [patients, setPatients] = useState([]);
  const [patientIdSearch, setPatientIdSearch] = useState('');
  const [patientNameSearch, setPatientNameSearch] = useState('');
  const [selectedPatient, setSelectedPatient] = useState(null);
  const [showIdDropdown, setShowIdDropdown] = useState(false);
  const [showNameDropdown, setShowNameDropdown] = useState(false);
  const [doctor, setDoctor] = useState(null);

  const [loading, setLoading] = useState(true);
  const [procedure, setProcedure] = useState('');
  const [surgeryDate, setSurgeryDate] = useState('');
  const [surgeryTime, setSurgeryTime] = useState('');
  const [duration, setDuration] = useState('120'); // Duration in minutes
  const [primaryDiagnosis, setPrimaryDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [urgency, setUrgency] = useState('Elective');
  const [selectedTheatre, setSelectedTheatre] = useState('');
  const [theatres, setTheatres] = useState([]);
  const [loadingRooms, setLoadingRooms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchInitData = async () => {
      try {
        setLoading(true);
        // Fetch doctor profile
        const docData = await getDoctorProfile();
        setDoctor(docData);

        // Fetch patients list for autocomplete
        const patientsData = await getDoctorPatients(true);
        setPatients(patientsData || []);

        // Fetch selected patient if id is passed in URL
        if (id && id !== 'new') {
          const p = await getDoctorPatient(id);
          setSelectedPatient(p);
          setPatientIdSearch(p.patientCode || '');
          setPatientNameSearch(p.name || '');
        }
      } catch (err) {
        console.error('Error fetching scheduling metadata:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchInitData();
  }, [id]);

  // Fetch available OT Rooms based on surgeryDate, surgeryTime, and duration
  useEffect(() => {
    const fetchAvailableOTRooms = async () => {
      if (!surgeryDate || !surgeryTime || !duration) {
        setTheatres([]);
        setSelectedTheatre('');
        return;
      }

      try {
        setLoadingRooms(true);
        // Calculate End Time (Start Time + Duration in minutes)
        let endTimeStr = surgeryTime;
        try {
          const [hours, minutes] = surgeryTime.split(':').map(Number);
          const totalMinutes = hours * 60 + minutes + Number(duration || 0);
          const endHours = String(Math.floor(totalMinutes / 60) % 24).padStart(2, '0');
          const endMinutes = String(totalMinutes % 60).padStart(2, '0');
          endTimeStr = `${endHours}:${endMinutes}`;
        } catch (e) {
          console.error(e);
        }

        const response = await axios.get(
          `/api/admin/surgeries/availability?date=${surgeryDate}&startTime=${surgeryTime}:00&endTime=${endTimeStr}:00`,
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
  }, [surgeryDate, surgeryTime, duration]);

  // Handle autocomplete matching by ID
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

  // Handle autocomplete matching by Name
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

  const handlePatientSelect = (p) => {
    setSelectedPatient(p);
    setPatientIdSearch(p.patientCode || '');
    setPatientNameSearch(p.name || '');
    setShowIdDropdown(false);
    setShowNameDropdown(false);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!selectedPatient) {
      Swal.fire('Missing Patient', 'Please select or search for a valid patient first.', 'warning');
      return;
    }
    if (!procedure.trim() || !surgeryDate || !surgeryTime || !selectedTheatre) {
      Swal.fire('Missing Details', 'Please fill in the procedure name, date, time, and operating theatre.', 'warning');
      return;
    }

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth();
    const currentDate = now.getDate();
    const currentHours = now.getHours();
    const currentMinutes = now.getMinutes();

    const [year, month, day] = surgeryDate.split('-').map(Number);
    const [hours, minutes] = surgeryTime.split(':').map(Number);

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

    // Calculate End Time (Start Time + Duration in minutes)
    let endTimeStr = surgeryTime;
    try {
      const [hours, minutes] = surgeryTime.split(':').map(Number);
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
      procedureName: procedure,
      casePriority: urgency,
      surgeryDate: surgeryDate,
      startTime: surgeryTime + ":00",
      endTime: endTimeStr + ":00",
      primaryDiagnosis: primaryDiagnosis,
      preOpInstructions: instructions,
      otRoom: selectedTheatre,
      status: 'Scheduled'
    };

    try {
      setIsSubmitting(true);
      await axios.post('/api/admin/surgeries', payload, getAuthHeader());

      await Swal.fire({
        icon: 'success',
        title: 'Surgery Scheduled',
        text: `Successfully scheduled ${procedure} for ${selectedPatient.name} on ${surgeryDate} at ${surgeryTime}.`,
        confirmButtonColor: '#061E8A'
      });
      navigate(fromPath, { state: location.state });
    } catch (err) {
      console.error(err);
      const errorMsg = err?.response?.data?.message || err?.response?.data?.error || 'Failed to schedule surgery. Please try again.';
      Swal.fire('Error', errorMsg, 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-gray-500">Loading schedule details...</div>;
  }

  // Autocomplete lists
  const filteredPatientsById = patients.filter(p => 
    p.patientCode?.toLowerCase().includes(patientIdSearch.toLowerCase())
  );

  const filteredPatientsByName = patients.filter(p => 
    p.name?.toLowerCase().includes(patientNameSearch.toLowerCase())
  );

  const todayDate = new Date().toLocaleDateString('en-CA');
  const currentTime = new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

  return (
    <div className="max-w-4xl mx-auto p-4 pb-12 flex flex-col gap-6">
      {/* HEADER */}
      <div className="flex items-center gap-4">
        <button
          onClick={() => navigate(fromPath, { state: location.state })}
          className="p-2.5 rounded-full bg-white hover:bg-gray-55 border border-gray-200 text-[#061E8A] transition-colors outline-none cursor-pointer"
        >
          <ArrowLeft size={18} />
        </button>
        <div>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">Schedule Surgery</h1>
          <p className="text-gray-400 mt-1 text-[13px]">Configure and request operation theatre slots for the patient</p>
        </div>
      </div>

      {/* FORM */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-5 shadow-sm">
        
        {/* ROW 1: 2 different text boxes in the same row for ID and Name */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {/* Patient ID */}
          <div className="flex flex-col gap-1.5 relative">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Patient ID *</label>
            <input
              type="text"
              value={patientIdSearch}
              onChange={(e) => handlePatientIdChange(e.target.value)}
              onFocus={() => setShowIdDropdown(true)}
              placeholder="Type Patient ID..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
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

          {/* Patient Name */}
          <div className="flex flex-col gap-1.5 relative">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Patient Name *</label>
            <input
              type="text"
              value={patientNameSearch}
              onChange={(e) => handlePatientNameChange(e.target.value)}
              onFocus={() => setShowNameDropdown(true)}
              placeholder="Type Patient Name..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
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
          <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Procedure Name *</label>
          <input
            type="text"
            value={procedure}
            onChange={(e) => setProcedure(e.target.value)}
            placeholder="e.g. Laparoscopic Appendectomy"
            className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
          />
        </div>

        {/* ROW 3: Urgency Level, Date, Time, Duration */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Urgency Level *</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
            >
              <option>Elective</option>
              <option>Emergency</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Surgery Date *</label>
            <input
              type="date"
              min={todayDate}
              value={surgeryDate}
              onChange={(e) => setSurgeryDate(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Start Time *</label>
            <input
              type="time"
              min={surgeryDate === todayDate ? currentTime : undefined}
              value={surgeryTime}
              onChange={(e) => setSurgeryTime(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Est. Duration *</label>
            <div className="relative">
              <input
                type="number"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="w-full bg-gray-50 border border-gray-200 rounded-xl p-3.5 pr-10 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
              />
              <span className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs text-gray-400 font-medium">min</span>
            </div>
          </div>
        </div>

        {/* ROW 5: Available Operation Theatres */}
        <div className="flex flex-col gap-1.5">
          <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Operating Theatre *</label>
          {loadingRooms ? (
            <div className="text-xs text-gray-400 italic">Checking availability conflicts...</div>
          ) : (
            <select
              value={selectedTheatre}
              onChange={(e) => setSelectedTheatre(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
            >
              {surgeryDate && surgeryTime && duration && theatres.length === 0 ? (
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

        {/* Notes */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Primary Diagnosis</label>
            <textarea
              value={primaryDiagnosis}
              onChange={(e) => setPrimaryDiagnosis(e.target.value)}
              placeholder="Primary diagnosis details..."
              rows={3}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] resize-none"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Pre-operative Instructions</label>
            <textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="NPO after midnight, secure blood units..."
              rows={3}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] resize-none"
            />
          </div>
        </div>

        <div className="flex justify-end gap-3 mt-4">
          <button
            type="button"
            onClick={() => navigate(fromPath, { state: location.state })}
            className="px-5 py-2.5 border border-gray-200 rounded-xl text-gray-600 hover:bg-gray-55 text-[13px] font-bold transition-all cursor-pointer outline-none bg-transparent"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isSubmitting}
            className="px-6 py-2.5 bg-[#061E8A] hover:bg-[#0c2bb3] text-white rounded-xl text-[13px] font-bold transition-all shadow-md cursor-pointer outline-none disabled:opacity-65"
          >
            {isSubmitting ? 'Scheduling...' : 'Confirm Schedule'}
          </button>
        </div>
      </form>
    </div>
  );
};

export default ScheduleSurgery;
