import React, { useEffect, useState } from 'react';
import { useLocation, useNavigate, useParams, Link } from 'react-router-dom';
import { ArrowLeft, Stethoscope, Pill, FlaskConical, Calendar, ClipboardList, Bed, Clock, User, AlertTriangle, FileText, Loader2, Activity, Clipboard, X } from 'lucide-react';
import { getDetailedPatientTimeline } from '../api/patientVisitsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

const formatSafeDate = (value) => {
  if (!value) return '-';
  if (Array.isArray(value)) {
    const [y, m, d, h = 0, min = 0, s = 0] = value;
    return new Date(y, m - 1, d, h, min, s).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
};

const formatDate = (value) => {
  if (!value) return '-';
  if (Array.isArray(value)) {
    const [y, m, d] = value;
    return new Date(y, m - 1, d).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
  }
  const parsed = new Date(value);
  return isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' });
};

const formatTime = (value) => {
  if (!value) return '-';
  if (Array.isArray(value)) {
    const [h = 0, m = 0] = value;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  if (typeof value === 'string') {
    const parts = value.split(':');
    if (parts.length >= 2) {
      const h = parseInt(parts[0], 10) || 0;
      const m = parts[1];
      return `${String(h).padStart(2, '0')}:${m}`;
    }
  }
  return String(value);
};

const StatusBadge = ({ status, color = 'gray' }) => {
  const colors = {
    green: 'bg-green-50 text-green-600 border-green-100',
    emerald: 'bg-emerald-50 text-emerald-600 border-emerald-100',
    amber: 'bg-amber-50 text-amber-600 border-amber-100',
    sky: 'bg-sky-50 text-sky-600 border-sky-100',
    purple: 'bg-purple-50 text-purple-600 border-purple-100',
    orange: 'bg-orange-50 text-orange-600 border-orange-100',
    indigo: 'bg-indigo-50 text-indigo-600 border-indigo-100',
    red: 'bg-red-50 text-red-600 border-red-100',
    gray: 'bg-gray-50 text-gray-600 border-gray-100'
  };
  return (
    <span className={`text-[10px] font-black uppercase tracking-wider px-2.5 py-1 rounded-full border ${colors[color] || colors.gray}`}>
      {status || 'N/A'}
    </span>
  );
};

const DetailRow = ({ label, value }) => {
  if (!value && value !== 0) return null;
  return (
    <div className="flex items-start gap-3 py-1.5">
      <span className="text-xs font-bold text-gray-400 uppercase tracking-wider min-w-[120px] shrink-0">{label}</span>
      <span className="text-[13px] font-semibold text-gray-800">{value}</span>
    </div>
  );
};

export default function PatientDailyHistory() {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();

  const dateStr = location.state?.dateStr || '';
  const displayDate = location.state?.displayDate || 'Visit Details';
  const patient = location.state?.patient || {};
  const fromPath = location.state?.fromPath || `/doctor/patients/${id}`;

  const [detailedEvents, setDetailedEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedImage, setSelectedImage] = useState(null);

  // Fetch detailed timeline from API and filter by selected date
  useEffect(() => {
    const fetchDetails = async () => {
      if (!patient.patientCode) {
        setDetailedEvents(location.state?.events || []);
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const allEvents = await getDetailedPatientTimeline(patient.patientCode);
        // Filter events to match the selected date
        const filtered = allEvents.filter(event => {
          if (!event.timestamp) return false;
          let eventDate = '';
          if (Array.isArray(event.timestamp)) {
            const [y, m, d] = event.timestamp;
            eventDate = `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
          } else {
            const tsStr = String(event.timestamp);
            if (tsStr.includes('T')) {
              eventDate = tsStr.split('T')[0];
            } else if (tsStr.includes(' ')) {
              eventDate = tsStr.split(' ')[0];
            } else {
              try {
                const d = new Date(event.timestamp);
                eventDate = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
              } catch (_) {
                eventDate = tsStr;
              }
            }
          }
          return eventDate === dateStr;
        });
        setDetailedEvents(filtered);
      } catch (err) {
        console.error('Failed to fetch detailed timeline:', err);
        setDetailedEvents(location.state?.events || []);
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [patient.patientCode, dateStr]);

  // Filter events by activity type
  const prescriptions = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('prescription'));
  const medicalNotes = detailedEvents.filter(e => (e.eventType || '').toLowerCase() === 'medical note');
  const allergies = detailedEvents.filter(e => (e.eventType || '').toLowerCase() === 'allergy');
  const labRequests = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('lab request'));
  const dressings = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('dressing request'));
  const surgeries = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('surgery schedule'));
  const completedSurgeries = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('surgery completed'));
  const inpatientHistory = detailedEvents.filter(e => {
    const type = (e.eventType || '').toLowerCase();
    return type.includes('admitted') || type.includes('moved') || type.includes('discharged') || type.includes('ward');
  });
  const referrals = detailedEvents.filter(e => (e.eventType || '').toLowerCase().includes('referral'));

  const isAdmitted = inpatientHistory.some(e => (e.eventType || '').toLowerCase().includes('admitted'));
  const isMoved = inpatientHistory.some(e => (e.eventType || '').toLowerCase().includes('moved'));
  const isDischarged = inpatientHistory.some(e => (e.eventType || '').toLowerCase().includes('discharged'));

  const overviewItems = [];
  if (prescriptions.length > 0) overviewItems.push({ label: 'Prescribed', icon: Pill, color: 'text-emerald-600' });
  if (labRequests.length > 0) overviewItems.push({ label: 'Test Requested', icon: FlaskConical, color: 'text-amber-600' });
  if (referrals.length > 0) overviewItems.push({ label: 'Doctor Referred', icon: User, color: 'text-orange-600' });
  if (surgeries.length > 0) overviewItems.push({ label: 'Surgery Scheduled', icon: Calendar, color: 'text-purple-600' });
  if (completedSurgeries.length > 0) overviewItems.push({ label: 'Surgery Completed', icon: Activity, color: 'text-green-600' });
  if (dressings.length > 0) overviewItems.push({ label: 'Dressing Requested', icon: ClipboardList, color: 'text-sky-600' });
  if (isAdmitted) overviewItems.push({ label: 'Admitted to ward', icon: Bed, color: 'text-indigo-600' });
  if (isMoved) overviewItems.push({ label: 'Moved ward', icon: Bed, color: 'text-indigo-600' });
  if (isDischarged) overviewItems.push({ label: 'Discharged', icon: Bed, color: 'text-indigo-600' });
  if (medicalNotes.length > 0) overviewItems.push({ label: 'Clinical note entered', icon: ClipboardList, color: 'text-blue-600' });
  if (allergies.length > 0) overviewItems.push({ label: 'Allergy Warning', icon: AlertTriangle, color: 'text-red-500' });

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full py-20">
        <Loader2 size={32} className="animate-spin text-[#061E8A] mb-4" />
        <p className="text-gray-500 font-semibold text-sm">Loading visit details...</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      {/* Header / Breadcrumbs */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            <Link to={fromPath} className="hover:text-[#061E8A] transition-colors">Patient Details</Link>
            <span className="text-gray-300">›</span>
            <span className="text-[#061E8A]">Visit Details</span>
          </nav>
          <div className="flex items-center gap-4">
            <button
              onClick={() => navigate(fromPath)}
              className="p-2.5 rounded-full bg-white hover:bg-gray-50 border border-gray-200 text-[#061E8A] transition-colors outline-none cursor-pointer"
            >
              <ArrowLeft size={18} />
            </button>
            <div>
              <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
                Visit Details
              </h1>
              <p className="text-sm text-gray-500 mt-1">{displayDate} — Comprehensive view of all clinical actions</p>
              {patient.doctorName && (
                <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 bg-blue-50 text-blue-700 rounded-lg text-xs font-bold border border-blue-100">
                  <Stethoscope size={14} /> Assigned Doctor: {formatDoctorDisplayName(patient.doctorName)}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT COLUMN: Activity Breakdown */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* MEDICAL NOTES */}
          {medicalNotes.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <ClipboardList size={18} className="text-blue-600" />
                Medical Notes
              </h3>
              <div className="flex flex-col gap-4">
                {medicalNotes.map((note, idx) => (
                  <div key={idx} className="bg-blue-50/50 rounded-2xl p-4 border border-blue-100 flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center shrink-0">
                      <Clipboard size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-[14px] font-bold text-gray-900">Clinical Note</h4>
                        <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-200">
                          {formatSafeDate(note.timestamp)}
                        </span>
                      </div>
                      <p className="text-[13px] font-medium text-gray-700 mt-1 whitespace-pre-wrap">{note.medicalNoteText}</p>
                      
                      {/* Attachments Grid */}
                      {note.medicalNoteAttachments && note.medicalNoteAttachments.length > 0 && (
                        <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
                          {note.medicalNoteAttachments.map((att, attIdx) => (
                            <div key={attIdx} className="bg-white rounded-xl overflow-hidden border border-blue-200 shadow-sm">
                              {att?.fileType && att.fileType.startsWith('image/') ? (
                                <div 
                                  onClick={() => setSelectedImage(att.fileData)}
                                  className="cursor-pointer"
                                >
                                  <img src={att.fileData} alt="attachment" className="w-full h-24 object-cover hover:opacity-90 transition-opacity" />
                                </div>
                              ) : (
                                <a href={att?.fileData} target="_blank" rel="noopener noreferrer" className="flex flex-col items-center justify-center h-24 bg-gray-50 p-2 text-center hover:bg-gray-100 transition-colors">
                                  <FileText size={24} className="text-blue-500 mb-1" />
                                  <span className="text-[10px] font-bold text-gray-600 truncate w-full">{att?.fileName || 'Attachment'}</span>
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      )}
                      
                      <div className="mt-3 flex items-center gap-2">
                        <Stethoscope size={14} className="text-gray-400" />
                        <span className="text-[12px] font-semibold text-gray-600">{note.medicalNoteDoctorName}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* ALLERGIES */}
          {allergies.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <AlertTriangle size={18} className="text-red-500" />
                Recorded Allergies
              </h3>
              <div className="flex flex-col gap-4">
                {allergies.map((allergy, idx) => (
                  <div key={idx} className="bg-red-50/50 rounded-2xl p-4 border border-red-100 flex gap-4">
                    <div className="w-10 h-10 rounded-full bg-red-100 text-red-500 flex items-center justify-center shrink-0">
                      <AlertTriangle size={18} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h4 className="text-[14px] font-bold text-gray-900">Allergy Warning</h4>
                        <span className="text-[11px] font-semibold text-gray-500 bg-white px-2 py-0.5 rounded-full border border-gray-200">
                          {formatSafeDate(allergy.timestamp)}
                        </span>
                      </div>
                      <p className="text-[13px] font-bold text-red-600 mt-1">{allergy.allergyDetails}</p>
                      <div className="mt-2 flex items-center gap-2">
                        <Stethoscope size={14} className="text-gray-400" />
                        <span className="text-[12px] font-semibold text-gray-600">{allergy.allergyDoctorName}</span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* PRESCRIPTIONS */}
          {prescriptions.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Pill size={18} className="text-emerald-600" />
                Prescriptions
              </h3>
              <div className="flex flex-col gap-5">
                {prescriptions.map((p, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold text-emerald-700 uppercase tracking-wider">Prescription #{i + 1}</span>
                        {p.prescriptionPriority && (
                          <StatusBadge status={p.prescriptionPriority} color={p.prescriptionPriority?.toLowerCase() === 'urgent' ? 'red' : 'gray'} />
                        )}
                      </div>
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12} /> {formatSafeDate(p.timestamp)}</span>
                    </div>
                    
                    <StatusBadge status={p.status || 'Sent'} color="emerald" />

                    {/* Prescription Items Table */}
                    {p.prescriptionItems && p.prescriptionItems.length > 0 && (
                      <div className="overflow-x-auto mt-2">
                        <table className="w-full text-left text-[12.5px] border-collapse">
                          <thead>
                            <tr className="bg-emerald-50 border-b border-emerald-100">
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Medicine</th>
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Qty</th>
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Meal</th>
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Morning</th>
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Afternoon</th>
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Night</th>
                              <th className="px-3 py-2.5 font-bold text-emerald-700 uppercase tracking-wider text-[10px]">Duration</th>
                            </tr>
                          </thead>
                          <tbody>
                            {p.prescriptionItems.map((item, j) => (
                              <tr key={j} className="border-b border-gray-100 hover:bg-emerald-50/40 transition-colors">
                                <td className="px-3 py-2.5 font-bold text-gray-900">{item.medicineName}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.quantity}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.mealTime}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.morningDose || '-'}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.afternoonDose || '-'}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.nightDose || '-'}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.duration || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {/* Special Instructions */}
                        {p.prescriptionItems.some(item => item.specialInstructions) && (
                          <div className="mt-3 bg-white rounded-lg p-3 border border-gray-100">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Special Instructions</span>
                            {p.prescriptionItems.filter(item => item.specialInstructions).map((item, j) => (
                              <p key={j} className="text-[12.5px] font-semibold text-gray-700 mt-1">
                                <span className="font-bold text-gray-900">{item.medicineName}:</span> {item.specialInstructions}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}


                  </div>
                ))}
              </div>
            </div>
          )}

          {/* LAB TESTS */}
          {labRequests.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <FlaskConical size={18} className="text-amber-600" />
                Laboratory Test Requests
              </h3>
              <div className="flex flex-col gap-5">
                {labRequests.map((l, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-amber-700 uppercase tracking-wider">Lab Request #{i + 1}</span>
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12} /> {formatSafeDate(l.timestamp)}</span>
                    </div>

                    <StatusBadge status={l.status || 'Requested'} color="amber" />

                    {/* Lab Items Table */}
                    {l.labRequestItems && l.labRequestItems.length > 0 && (
                      <div className="overflow-x-auto mt-2">
                        <table className="w-full text-left text-[12.5px] border-collapse">
                          <thead>
                            <tr className="bg-amber-50 border-b border-amber-100">
                              <th className="px-3 py-2.5 font-bold text-amber-700 uppercase tracking-wider text-[10px]">Test Name</th>
                              <th className="px-3 py-2.5 font-bold text-amber-700 uppercase tracking-wider text-[10px]">Code</th>
                              <th className="px-3 py-2.5 font-bold text-amber-700 uppercase tracking-wider text-[10px]">Status</th>
                              <th className="px-3 py-2.5 font-bold text-amber-700 uppercase tracking-wider text-[10px]">Emergency</th>
                              <th className="px-3 py-2.5 font-bold text-amber-700 uppercase tracking-wider text-[10px]">Result</th>
                            </tr>
                          </thead>
                          <tbody>
                            {l.labRequestItems.map((item, j) => (
                              <tr key={j} className="border-b border-gray-100 hover:bg-amber-50/40 transition-colors">
                                <td className="px-3 py-2.5 font-bold text-gray-900">{item.testName}</td>
                                <td className="px-3 py-2.5 font-semibold text-gray-500">{item.testCode}</td>
                                <td className="px-3 py-2.5">
                                  <StatusBadge status={item.status} color={item.status === 'COMPLETED' ? 'green' : 'amber'} />
                                </td>
                                <td className="px-3 py-2.5">
                                  {item.emergency ? (
                                    <span className="text-[10px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-red-50 text-red-600 border border-red-100 flex items-center gap-1 w-fit">
                                      <AlertTriangle size={10} /> Yes
                                    </span>
                                  ) : (
                                    <span className="text-[12px] font-semibold text-gray-400">No</span>
                                  )}
                                </td>
                                <td className="px-3 py-2.5 font-semibold text-gray-700">{item.resultValue || '-'}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        {/* Specifications */}
                        {l.labRequestItems.some(item => item.specification) && (
                          <div className="mt-3 bg-white rounded-lg p-3 border border-gray-100">
                            <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Test Specifications</span>
                            {l.labRequestItems.filter(item => item.specification).map((item, j) => (
                              <p key={j} className="text-[12.5px] font-semibold text-gray-700 mt-1">
                                <span className="font-bold text-gray-900">{item.testName}:</span> {item.specification}
                              </p>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Lab Notes */}
                    {l.labNotes && (
                      <div className="bg-white rounded-lg p-3 border border-gray-100 mt-1">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Doctor Notes</span>
                        <p className="text-[13px] font-semibold text-gray-800 mt-1 whitespace-pre-wrap">{l.labNotes}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* SURGERIES */}
          {surgeries.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Calendar size={18} className="text-purple-600" />
                Scheduled Surgeries
              </h3>
              <div className="flex flex-col gap-5">
                {surgeries.map((s, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-purple-700 uppercase tracking-wider">Surgery #{i + 1}</span>
                      <StatusBadge status={s.status || 'Scheduled'} color="purple" />
                    </div>

                    {/* Surgery Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1">
                      <DetailRow label="Procedure" value={s.procedureName} />
                      <DetailRow label="Surgery Date" value={s.surgeryDate ? formatDate(s.surgeryDate) : '-'} />
                      <DetailRow label="Start Time" value={s.surgeryStartTime ? formatTime(s.surgeryStartTime) : '-'} />
                      <DetailRow label="End Time" value={s.surgeryEndTime ? formatTime(s.surgeryEndTime) : '-'} />
                      <DetailRow label="OT Room" value={s.otRoom || '-'} />
                      <DetailRow label="Priority" value={s.casePriority} />
                    </div>

                    {/* Primary Diagnosis */}
                    {s.primaryDiagnosis && (
                      <div className="bg-white rounded-lg p-3 border border-gray-100 mt-2">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Primary Diagnosis</span>
                        <p className="text-[13px] font-semibold text-gray-800 mt-1 whitespace-pre-wrap">{s.primaryDiagnosis}</p>
                      </div>
                    )}

                    {/* Pre-Op Instructions */}
                    {s.preOpInstructions && (
                      <div className="bg-purple-50 rounded-lg p-3 border border-purple-100 mt-1">
                        <span className="text-[10px] font-bold text-purple-600 uppercase tracking-wider flex items-center gap-1">
                          <FileText size={11} /> Pre-Operative Instructions
                        </span>
                        <p className="text-[13px] font-semibold text-gray-800 mt-1 whitespace-pre-wrap">{s.preOpInstructions}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* COMPLETED SURGERIES */}
          {completedSurgeries.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Activity size={18} className="text-green-600" />
                Completed Surgeries
              </h3>
              <div className="flex flex-col gap-5">
                {completedSurgeries.map((s, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-green-700 uppercase tracking-wider">Surgery #{i + 1}</span>
                      <StatusBadge status="Completed" color="green" />
                    </div>

                    {/* Completed Surgery Details Grid */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1">
                      <DetailRow label="Procedure" value={s.procedureName} />
                      <DetailRow label="Doctor" value={s.surgeryDoctorName || '-'} />
                      <DetailRow label="Actual Start" value={s.surgeryActualStartTime ? formatTime(s.surgeryActualStartTime) : '-'} />
                      <DetailRow label="Actual End" value={s.surgeryActualEndTime ? formatTime(s.surgeryActualEndTime) : '-'} />
                      <DetailRow label="Total Duration" value={s.totalDuration ? s.totalDuration : '-'} />
                      <DetailRow label="OT Room" value={s.otRoom || '-'} />
                      {s.observationNotes && (
                        <div className="col-span-1 sm:col-span-2 mt-2">
                          <DetailRow label="Observations / Notes" value={s.observationNotes} />
                        </div>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* DRESSING ORDERS */}
          {dressings.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <ClipboardList size={18} className="text-sky-600" />
                Dressing & Wound Care
              </h3>
              <div className="flex flex-col gap-4">
                {dressings.map((d, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-sky-700 uppercase tracking-wider">Dressing Request #{i + 1}</span>
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12} /> {formatSafeDate(d.timestamp)}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1">
                      <DetailRow label="Type" value={d.dressingType} />
                      <DetailRow label="Frequency" value={d.dressingFrequency} />
                      <DetailRow label="Room" value={d.dressingRoomName || '-'} />
                    </div>

                    <StatusBadge status={d.status || 'Pending'} color="sky" />

                    {/* Diagnosis */}
                    {d.dressingDiagnosis && (
                      <div className="bg-white rounded-lg p-3 border border-gray-100 mt-1">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Diagnosis</span>
                        <p className="text-[13px] font-semibold text-gray-800 mt-1 whitespace-pre-wrap">{d.dressingDiagnosis}</p>
                      </div>
                    )}

                    {/* Instructions */}
                    {d.dressingInstructions && (
                      <div className="bg-sky-50 rounded-lg p-3 border border-sky-100 mt-1">
                        <span className="text-[10px] font-bold text-sky-600 uppercase tracking-wider">Instructions</span>
                        <p className="text-[13px] font-semibold text-gray-800 mt-1 whitespace-pre-wrap">{d.dressingInstructions}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* REFERRALS */}
          {referrals.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <User size={18} className="text-orange-600" />
                Specialist Referrals
              </h3>
              <div className="flex flex-col gap-4">
                {referrals.map((r, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-orange-700 uppercase tracking-wider">Referral #{i + 1}</span>
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12} /> {formatSafeDate(r.timestamp)}</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1">
                      <DetailRow label="Referred To" value={formatDoctorDisplayName(r.referredToDoctorName)} />
                    </div>

                    <StatusBadge status={r.status || 'Referred'} color="orange" />

                    {/* Referral Notes */}
                    {r.referralNotes && (
                      <div className="bg-white rounded-lg p-3 border border-gray-100 mt-1">
                        <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider">Referral Notes</span>
                        <p className="text-[13px] font-semibold text-gray-800 mt-1 whitespace-pre-wrap">{r.referralNotes}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* INPATIENT EVENTS (ADMIT, MOVE, DISCHARGE) */}
          {inpatientHistory.length > 0 && (
            <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
              <h3 className="text-[15px] font-bold text-gray-900 flex items-center gap-2 border-b border-gray-100 pb-3">
                <Bed size={18} className="text-indigo-600" />
                Admission & Ward Activities
              </h3>
              <div className="flex flex-col gap-4">
                {inpatientHistory.map((h, i) => (
                  <div key={i} className="bg-gray-50 rounded-xl p-5 border border-gray-100 flex flex-col gap-3">
                    <div className="flex justify-between items-start">
                      <span className="text-xs font-bold text-indigo-700 uppercase tracking-wider capitalize">{h.eventType}</span>
                      <span className="text-xs text-gray-400 flex items-center gap-1"><Clock size={12} /> {formatSafeDate(h.timestamp)}</span>
                    </div>

                    <p className="text-[13.5px] font-bold text-gray-800">{h.description}</p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1 mt-1">
                      <DetailRow label="Previous Ward" value={h.previousWard} />
                      <DetailRow label="Previous Bed" value={h.previousBed} />
                      <DetailRow label="Admitting Doctor" value={formatDoctorDisplayName(h.admitDoctorName)} />
                      <DetailRow label="Discharging Doctor" value={formatDoctorDisplayName(h.dischargeDoctorName)} />
                    </div>

                    <StatusBadge status={h.status || 'Completed'} color="indigo" />
                  </div>
                ))}
              </div>
            </div>
          )}

          {detailedEvents.length === 0 && (
            <p className="text-gray-500 text-center font-bold py-10 italic bg-white rounded-[1.5rem] border border-gray-150">
              No detailed activities logged for this date.
            </p>
          )}

        </div>

        {/* RIGHT COLUMN: Patient Short Summary Card & Day Overview */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider">Patient Summary</h4>
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-[#EAF6FF] flex items-center justify-center text-[#4DA3D4] font-black text-lg border border-gray-150">
                {patient.fullName ? patient.fullName.substring(0, 2).toUpperCase() : patient.name ? patient.name.substring(0, 2).toUpperCase() : 'PT'}
              </div>
              <div>
                <h3 className="text-[15px] font-bold text-gray-900">{patient.fullName || patient.name || 'Patient Details'}</h3>
                <p className="text-xs text-gray-400 font-semibold mt-0.5">ID: {patient.patientCode}</p>
              </div>
            </div>
            <div className="border-t border-gray-100 pt-4 flex flex-col gap-2.5 text-sm font-semibold text-gray-600">
              <p className="flex justify-between"><span>Age:</span> <span className="text-gray-900 font-bold">{patient.age} Yrs</span></p>
              <p className="flex justify-between"><span>Gender:</span> <span className="text-gray-900 font-bold">{patient.sex}</span></p>
              <p className="flex justify-between"><span>Status:</span> <span className="text-gray-900 font-bold">{patient.isInpatient ? 'Inpatient' : 'Outpatient'}</span></p>
            </div>
          </div>

          {/* Day Overview Stats */}
          <div className="bg-white rounded-[1.5rem] p-6 shadow-sm border border-gray-150 flex flex-col gap-4">
            <h4 className="text-[12px] font-bold text-gray-900 uppercase tracking-wider">Day Overview</h4>
            <div className="flex flex-col gap-2.5">
              {overviewItems.map((stat, idx) => (
                <div key={idx} className="flex items-center gap-3 px-4 py-3 bg-gray-50 rounded-xl border border-gray-100">
                  <stat.icon size={16} className={stat.color} />
                  <span className="text-[14px] font-bold text-gray-800">{stat.label}</span>
                </div>
              ))}
              {detailedEvents.length === 0 && (
                <p className="text-gray-400 text-[12.5px] font-semibold italic text-center py-4">No activities logged</p>
              )}
            </div>
          </div>
        </div>

      </div>

      {/* Full-screen Image Modal */}
      {selectedImage && (
        <div 
          className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/80 backdrop-blur-sm"
          onClick={() => setSelectedImage(null)}
        >
          <div className="relative max-w-[90vw] max-h-[90vh]" onClick={e => e.stopPropagation()}>
            <button 
              onClick={() => setSelectedImage(null)}
              className="fixed top-6 right-6 p-2 text-white/70 hover:text-white transition-colors bg-black/40 hover:bg-black/60 rounded-full z-50"
            >
              <X size={24} />
            </button>
            <img 
              src={selectedImage} 
              alt="Expanded view" 
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
            />
          </div>
        </div>
      )}
    </div>
  );
}
