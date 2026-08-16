import React, { useEffect, useState, useMemo } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { ChevronRight, Loader2 } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getPatientTimeline } from '../api/patientVisitsApi';

const PatientMedicalRecord = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [visits, setVisits] = useState([]);

  useEffect(() => {
    const fetchPatientData = async () => {
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
        if (data?.patientCode) {
          const timelineData = await getPatientTimeline(data.patientCode);
          setVisits(timelineData);
        }
      } catch (err) {
        console.error('Failed to load patient medical record:', err);
      } finally {
        setLoading(false);
      }
    };
    fetchPatientData();
  }, [id]);

  // Group visits by date
  const groupedHistoryByDate = useMemo(() => {
    return visits.reduce((acc, event) => {
      let dateStr = '';
      if (Array.isArray(event.timestamp)) {
        const [y, m, d] = event.timestamp;
        dateStr = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
      } else if (event.timestamp) {
        const tsStr = String(event.timestamp);
        if (tsStr.includes('T')) {
          dateStr = tsStr.split('T')[0];
        } else if (tsStr.includes(' ')) {
          dateStr = tsStr.split(' ')[0];
        } else {
          try {
            const d = new Date(event.timestamp);
            dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
          } catch (_) {
            dateStr = tsStr || 'Unknown Date';
          }
        }
      } else {
        dateStr = 'Unknown Date';
      }
      
      if (!acc[dateStr]) acc[dateStr] = [];
      acc[dateStr].push(event);
      return acc;
    }, {});
  }, [visits]);

  const uniqueHistoryDates = useMemo(() => {
    return Object.keys(groupedHistoryByDate).sort((a, b) => b.localeCompare(a));
  }, [groupedHistoryByDate]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-24">
        <Loader2 size={32} className="animate-spin text-[#061E8A]" />
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="p-8 text-center">
        <h2 className="text-xl font-bold text-gray-800">Patient Not Found</h2>
        <p className="text-gray-500 mt-2">The requested medical record could not be loaded.</p>
        <button 
          onClick={() => navigate('/doctor/records')}
          className="mt-4 px-6 py-2 bg-[#061E8A] text-white rounded-lg hover:bg-blue-900"
        >
          Return to Medical Records
        </button>
      </div>
    );
  }



  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      
      {/* ── BREADCRUMB + TITLE ── */}
      <div>
        <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
          <Link to="/doctor/records" className="hover:text-[#061E8A] transition-colors">
            Medical Records
          </Link>
          <span className="text-gray-300">›</span>
          <span className="text-[#061E8A]">Details</span>
        </nav>
        <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
          Patient Medical Record
        </h1>
      </div>

      {/* ── PATIENT HEADER CARD ── */}
      <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-[22px] font-black text-gray-900 mb-1">{patient.name}</h2>
          <div className="flex flex-wrap items-center gap-3 text-sm text-gray-500 font-medium">
            <span className="bg-gray-100 px-2 py-0.5 rounded font-bold text-gray-700">ID: {patient.patientCode}</span>

          </div>
        </div>
        

      </div>

      {/* ── MEDICAL HISTORY TIMELINE ── */}
      <div className="bg-white rounded-[1.5rem] p-6 sm:p-8 shadow-sm border border-gray-100 w-full mt-2">
        <h3 className="text-[17px] font-black text-gray-900 mb-5">Medical History & Visits</h3>
        
        {uniqueHistoryDates.length === 0 ? (
          <p className="text-gray-500 text-[13.5px] font-semibold italic">No previous history or visits found.</p>
        ) : (
          <div className="flex flex-col gap-3">
            {uniqueHistoryDates.map((dateStr) => {
              const events = groupedHistoryByDate[dateStr];
              let displayDate = dateStr;
              try {
                const [y, m, d] = dateStr.split('-').map(Number);
                displayDate = new Date(y, m - 1, d).toLocaleDateString(undefined, {
                  weekday: 'long',
                  year: 'numeric',
                  month: 'long',
                  day: 'numeric'
                });
              } catch (_) {}
              
              return (
                <button
                  key={dateStr}
                  onClick={() => navigate(`/doctor/patients/${patient.id}/history/${dateStr}`, {
                    state: {
                      fromLabel: 'Medical Record Details',
                      fromPath: location.pathname,
                      dateStr,
                      displayDate,
                      events,
                      patient
                    }
                  })}
                  className="flex items-center justify-between w-full p-5 bg-gray-50 hover:bg-gray-100 rounded-2xl border border-gray-150 shadow-xs hover:border-blue-200 transition-all text-left outline-none cursor-pointer group"
                >
                  <div>
                    <h4 className="font-extrabold text-[15px] text-gray-900 group-hover:text-[#061E8A] transition-colors">{displayDate}</h4>
                    <p className="text-gray-400 text-[12px] font-semibold mt-1">
                      {events.length} {events.length === 1 ? 'Activity' : 'Activities'} logged
                    </p>
                  </div>
                  <div className="text-[#061E8A] bg-white p-2.5 rounded-full border border-gray-200 group-hover:bg-[#EAF6FF] transition-all">
                    <ChevronRight size={16} strokeWidth={2.5} className="shrink-0" />
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>

    </div>
  );
};

export default PatientMedicalRecord;
