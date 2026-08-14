import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { ArrowLeft, User, Calendar, Clock, Activity, AlertCircle, CheckCircle } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import Swal from 'sweetalert2';

const ScheduleSurgery = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const fromPath = location.state?.fromPath || `/doctor/patients/${id}/consultation`;
  const fromLabel = location.state?.fromLabel || 'Consultation';

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [procedure, setProcedure] = useState('');
  const [surgeryDate, setSurgeryDate] = useState('');
  const [surgeryTime, setSurgeryTime] = useState('');
  const [theatreRoom, setTheatreRoom] = useState('OT Room 1');
  const [urgency, setUrgency] = useState('Routine');
  const [instructions, setInstructions] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    const fetchPatient = async () => {
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchPatient();
  }, [id]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!procedure.trim() || !surgeryDate || !surgeryTime) {
      Swal.fire('Missing Details', 'Please fill in the procedure name, date, and time.', 'warning');
      return;
    }

    try {
      setIsSubmitting(true);
      // Simulate API call
      await new Promise(r => setTimeout(r, 1200));

      await Swal.fire({
        icon: 'success',
        title: 'Surgery Scheduled',
        text: `Successfully scheduled ${procedure} for ${patient.name} on ${surgeryDate} at ${surgeryTime}.`,
        confirmButtonColor: '#061E8A'
      });
      navigate(fromPath, { state: location.state });
    } catch (err) {
      Swal.fire('Error', 'Failed to schedule surgery. Please try again.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return <div className="p-10 text-center text-gray-500">Loading patient details...</div>;
  }

  if (!patient) {
    return <div className="p-10 text-center text-red-500">Patient not found.</div>;
  }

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

      {/* PATIENT INFO CARD */}
      <div className="bg-white rounded-2xl border border-gray-200 p-5 flex items-center gap-4 shadow-sm">
        <div className="w-12 h-12 rounded-full bg-[#EAF6FF] text-[#061E8A] flex items-center justify-center shrink-0">
          <User size={22} />
        </div>
        <div>
          <h3 className="font-extrabold text-[16px] text-gray-900 leading-tight">{patient.name}</h3>
          <p className="text-[12px] text-gray-500 mt-1">
            ID: #{patient.patientCode} • Age: {patient.age} • {patient.sex} • Group: {patient.bloodGroup || 'N/A'}
          </p>
        </div>
      </div>

      {/* FORM */}
      <form onSubmit={handleSubmit} className="bg-white rounded-2xl border border-gray-200 p-6 flex flex-col gap-5 shadow-sm">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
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

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Urgency Level *</label>
            <select
              value={urgency}
              onChange={(e) => setUrgency(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
            >
              <option>Routine</option>
              <option>Urgent</option>
              <option>Emergency</option>
            </select>
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Surgery Date *</label>
            <input
              type="date"
              value={surgeryDate}
              onChange={(e) => setSurgeryDate(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Surgery Time *</label>
            <input
              type="time"
              value={surgeryTime}
              onChange={(e) => setSurgeryTime(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A]"
            />
          </div>

          <div className="flex flex-col gap-1.5">
            <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Operating Theatre *</label>
            <select
              value={theatreRoom}
              onChange={(e) => setTheatreRoom(e.target.value)}
              className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-bold text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] cursor-pointer"
            >
              <option>OT Room 1 - General</option>
              <option>OT Room 2 - Cardiac</option>
              <option>OT Room 3 - Orthopedic</option>
              <option>OT Room 4 - Emergency</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col gap-1.5">
          <label className="text-[11.5px] font-bold text-gray-400 uppercase tracking-wider">Pre-operative Instructions</label>
          <textarea
            value={instructions}
            onChange={(e) => setInstructions(e.target.value)}
            placeholder="NPO after midnight, secure blood units..."
            rows={4}
            className="bg-gray-50 border border-gray-200 rounded-xl p-3.5 text-[13px] font-medium text-gray-700 outline-none focus:ring-1 focus:ring-[#061E8A] resize-none"
          />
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
