import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Paperclip, Image as ImageIcon } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getVisitDetails } from '../api/patientVisitsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

const formatDateTime = (value) => {
  if (!value) {
    return '-';
  }

  // Handle Java LocalDateTime serialized as array [year, month, day, hour, minute, second]
  if (Array.isArray(value)) {
    const [y, m, d, h = 0, min = 0, s = 0] = value;
    const date = new Date(y, m - 1, d, h, min, s);
    return date.toLocaleString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: false,
    });
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return parsed.toLocaleString('en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  });
};

const isImage = (fileType = '') => String(fileType).toLowerCase().startsWith('image/');

const PatientNotesView = () => {
  const { id, visitId } = useParams();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [visitDetails, setVisitDetails] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const [patientData, detailsData] = await Promise.all([
          getDoctorPatient(id),
          visitId ? getVisitDetails(visitId) : Promise.resolve(null),
        ]);
        setPatient(patientData || null);
        setVisitDetails(detailsData || null);
      } catch (_) {
        setPatient(null);
        setVisitDetails(null);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, visitId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Loading Visit Details...</h2>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h2>
        <Link to="/doctor/patients" className="text-[#4DA3D4] hover:underline font-medium">Return to Patients List</Link>
      </div>
    );
  }

  if (!visitId || !visitDetails?.visit) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Visit Details Not Found</h2>
        <Link to={`/doctor/patients/${id}`} className="text-[#4DA3D4] hover:underline font-medium">Return to Patient Details</Link>
      </div>
    );
  }

  const breadcrumbLabel = location.state?.fromLabel || 'Patients';
  const breadcrumbPath = location.state?.fromPath || '/doctor/patients';
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath,
  };

  const notes = Array.isArray(visitDetails.notes) ? visitDetails.notes : [];
  const prescriptions = Array.isArray(visitDetails.prescriptions)
    ? visitDetails.prescriptions
    : (Array.isArray(visitDetails.prescriptionDetails) ? visitDetails.prescriptionDetails : []);
  const requestedTests = Array.isArray(visitDetails.requestedTests)
    ? visitDetails.requestedTests
    : (Array.isArray(visitDetails.labRequests) ? visitDetails.labRequests : []);
  const referrals = Array.isArray(visitDetails.referrals) ? visitDetails.referrals : [];

  const calculateDuration = (start, end) => {
    if (!start || !end) return 'Unknown';
    const startTime = new Date(start).getTime();
    const endTime = new Date(end).getTime();
    const diff = Math.max(0, endTime - startTime);
    const minutes = Math.floor(diff / 60000);
    const seconds = Math.floor((diff % 60000) / 1000);
    if (minutes === 0 && seconds === 0) return 'Just now';
    if (minutes === 0) return `${seconds} seconds`;
    return `${minutes} mins ${seconds} secs`;
  };

  return (
    <div className="flex flex-col gap-6 pb-10">
      <div className="flex items-start justify-between gap-4">
        <div>
          <nav className="flex items-center gap-1.5 text-[12.5px] text-gray-400 font-semibold mb-2">
            <Link to={breadcrumbPath} className="hover:text-[#061E8A] transition-colors">{breadcrumbLabel}</Link>
            <span className="text-gray-300">›</span>
            <Link to={`/doctor/patients/${id}`} state={breadcrumbState} className="hover:text-[#061E8A] transition-colors">
              Patient Files
            </Link>
            <span className="text-gray-300">›</span>
            <span className="text-[#061E8A]">Visit Details</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Visit Details
          </h1>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <p className="text-[12px] uppercase tracking-[0.2em] text-[#53B4E4] font-extrabold mb-2">Consultation Visit</p>
        <h2 className="text-[26px] font-extrabold text-gray-900 leading-tight mb-2">
          {patient.patientCode}-{patient.name}
        </h2>
        <div className="flex flex-col gap-1 mt-3">
          <p className="text-[14px] text-gray-500"><span className="font-semibold text-gray-700">Visit Type:</span> {visitDetails.visit.visitType ? String(visitDetails.visit.visitType).replace('_', ' ') : '-'}</p>
          <p className="text-[14px] text-gray-500"><span className="font-semibold text-gray-700">Date:</span> {formatDateTime(visitDetails.visit.visitDate)}</p>
          <p className="text-[14px] text-gray-500"><span className="font-semibold text-gray-700">Duration:</span> {calculateDuration(visitDetails.visit.createdAt, visitDetails.visit.visitDate)}</p>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-[18px] font-bold text-gray-900 mb-3">Diagnosis</h2>
        <p className="text-[14px] text-gray-700 whitespace-pre-wrap">{visitDetails.diagnosis || '-'}</p>
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-[18px] font-bold text-gray-900 mb-4">Notes</h2>
        {notes.length === 0 ? (
          <p className="text-[14px] text-gray-500">No notes saved for this visit.</p>
        ) : (
          <div className="space-y-3">
            {notes.map((note) => (
              <div key={note.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4">
                <p className="text-[12px] text-gray-500 mb-2">{formatDateTime(note.createdAt)}</p>
                {note.noteText ? (
                  <p className="text-[14px] text-gray-800 whitespace-pre-wrap mb-3">{note.noteText}</p>
                ) : (
                  <p className="text-[13px] text-gray-500 italic mb-3">No text note</p>
                )}

                {Array.isArray(note.attachments) && note.attachments.length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {note.attachments.map((attachment) => (
                      <div key={attachment.id} className="rounded-lg border border-gray-200 bg-white p-3">
                        <p className="text-[12px] font-semibold text-gray-700 mb-2 break-all">{attachment.fileName}</p>
                        {isImage(attachment.fileType) ? (
                          <img
                            src={attachment.fileDataUrl}
                            alt={attachment.fileName || 'Note image'}
                            className="w-full h-52 object-cover rounded-md bg-gray-50"
                          />
                        ) : (
                          <a
                            href={attachment.fileDataUrl}
                            download={attachment.fileName || 'attachment'}
                            className="inline-flex items-center px-3 py-2 rounded-md bg-[#EEF8FD] text-[#2B8FBF] font-semibold text-[12px]"
                          >
                            Download file
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-[18px] font-bold text-gray-900 mb-4">Prescriptions</h2>
        {prescriptions.length === 0 ? (
          <p className="text-[14px] text-gray-500">No prescriptions added in this visit.</p>
        ) : (
          <div className="space-y-3">
            {prescriptions.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4">
                <p className="text-[13px] font-semibold text-gray-800">Prescription</p>
                {item.notes && <p className="text-[13px] text-gray-600 whitespace-pre-wrap mt-1">Notes: {item.notes}</p>}

                {Array.isArray(item.items) && item.items.length > 0 ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-[12px] text-gray-500 border-b border-gray-200">
                          <th className="py-2 pr-3">Medicine</th>
                          <th className="py-2 pr-3">Quantity</th>
                          <th className="py-2 pr-3">Meal Time</th>
                          <th className="py-2 pr-3">Morning</th>
                          <th className="py-2 pr-3">Afternoon</th>
                          <th className="py-2 pr-3">Night</th>
                          <th className="py-2">Instructions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.items.map((med, idx) => (
                          <tr key={`${med.medicineCode || med.medicineName}-${idx}`} className="text-[13px] text-gray-700 border-b border-gray-100 last:border-0">
                            <td className="py-2 pr-3">{med.medicineName || '-'}{med.medicineCode ? ` (${med.medicineCode})` : ''}</td>
                            <td className="py-2 pr-3">{med.quantity || '-'}</td>
                            <td className="py-2 pr-3">{med.mealTime || '-'}</td>
                            <td className="py-2 pr-3">{med.morningDose || '-'}</td>
                            <td className="py-2 pr-3">{med.afternoonDose || '-'}</td>
                            <td className="py-2 pr-3">{med.nightDose || '-'}</td>
                            <td className="py-2">{med.specialInstructions || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-[13px] text-gray-500 mt-2">No medicine items found.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-[18px] font-bold text-gray-900 mb-4">Requested Tests</h2>
        {requestedTests.length === 0 ? (
          <p className="text-[14px] text-gray-500">No test requests added in this visit.</p>
        ) : (
          <div className="space-y-3">
            {requestedTests.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4">
                <p className="text-[13px] font-semibold text-gray-800">Test Request</p>
                {item.notes && <p className="text-[13px] text-gray-600 whitespace-pre-wrap mt-1">Notes: {item.notes}</p>}

                {Array.isArray(item.items) && item.items.length > 0 ? (
                  <div className="mt-3 overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className="text-[12px] text-gray-500 border-b border-gray-200">
                          <th className="py-2 pr-3">Test</th>
                          <th className="py-2 pr-3">Requested Before</th>
                          <th className="py-2 pr-3">Specification</th>
                          <th className="py-2 pr-3">Emergency</th>
                          <th className="py-2">Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {item.items.map((test, idx) => (
                          <tr key={`${test.testCode || test.testName}-${idx}`} className="text-[13px] text-gray-700 border-b border-gray-100 last:border-0">
                            <td className="py-2 pr-3">{test.testName || '-'}{test.testCode ? ` (${test.testCode})` : ''}</td>
                            <td className="py-2 pr-3">{test.requestedBefore || '-'}</td>
                            <td className="py-2 pr-3">{test.specification || '-'}</td>
                            <td className="py-2 pr-3">{test.emergency ? 'Yes' : 'No'}</td>
                            <td className="py-2">{test.status || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="text-[13px] text-gray-500 mt-2">No test items found.</p>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {visitDetails.inpatientHistory && visitDetails.inpatientHistory.length > 0 && (
        <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
          <h2 className="text-[18px] font-bold text-gray-900 mb-4">Inpatient Actions</h2>
          <div className="space-y-3">
            {visitDetails.inpatientHistory.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4 flex justify-between items-start">
                <div>
                  <p className="text-[13px] font-bold text-indigo-700 capitalize">{item.actionType.toLowerCase()}</p>
                  <p className="text-[14px] text-gray-700 whitespace-pre-wrap mt-1">{item.description}</p>
                </div>
                <div className="text-[11px] text-gray-400 font-semibold">{formatDateTime(item.actionDate)}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <h2 className="text-[18px] font-bold text-gray-900 mb-4">Referrals</h2>
        {referrals.length === 0 ? (
          <p className="text-[14px] text-gray-500">No referrals sent in this visit.</p>
        ) : (
          <div className="space-y-3">
            {referrals.map((item) => (
              <div key={item.id} className="rounded-xl border border-gray-100 bg-[#FCFCFD] p-4">
                <p className="text-[13px] font-semibold text-gray-800">To: {formatDoctorDisplayName(item.referredToDoctorName)} ({item.referredToDoctorCode})</p>
                {item.notes && <p className="text-[13px] text-gray-600 whitespace-pre-wrap mt-1">Notes: {item.notes}</p>}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default PatientNotesView;
