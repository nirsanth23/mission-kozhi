import React, { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { Download, FileText, Image as ImageIcon, StickyNote } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getPatientNotes } from '../api/patientNotesStorage';

const formatDateTime = (isoDate) => {
  try {
    return new Date(isoDate).toLocaleString();
  } catch (_) {
    return isoDate;
  }
};

const isImage = (fileType = '') => fileType.startsWith('image/');

const getAttachments = (item) => {
  if (Array.isArray(item.attachments) && item.attachments.length > 0) {
    return item.attachments;
  }

  if (item.fileName || item.fileDataUrl) {
    return [{
      id: `${item.id}_legacy`,
      fileName: item.fileName || null,
      fileType: item.fileType || null,
      fileDataUrl: item.fileDataUrl || null,
    }];
  }

  return [];
};

const PatientNotesView = () => {
  const { id } = useParams();
  const location = useLocation();

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [notes, setNotes] = useState([]);

  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);
        const patientData = await getDoctorPatient(id);
        setPatient(patientData);
      } catch (_) {
        setPatient(null);
      } finally {
        setLoading(false);
      }

      setNotes(getPatientNotes(id));
    };

    loadData();
  }, [id]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Loading Notes...</h2>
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

  const breadcrumbLabel = location.state?.fromLabel || 'Patients';
  const breadcrumbPath = location.state?.fromPath || '/doctor/patients';
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath,
  };

  const notesWithText = notes.filter((item) => item.noteText).length;
  const attachmentCount = notes.reduce((count, item) => count + getAttachments(item).length, 0);
  const imageFiles = notes.reduce((count, item) => count + getAttachments(item).filter((attachment) => isImage(attachment.fileType)).length, 0);

  return (
    <div className="flex flex-col gap-6 pb-10">
      <h1 className="text-[24px] font-bold text-gray-900 tracking-tight flex items-center gap-2">
        <Link to={breadcrumbPath} className="text-gray-600 hover:text-gray-900 transition-colors">{breadcrumbLabel}</Link>
        <span className="text-gray-400 text-lg">&gt;</span>
        <Link to={`/doctor/patients/${id}`} state={breadcrumbState} className="text-gray-600 hover:text-gray-900 transition-colors">
          {patient.patientCode}-{patient.name}
        </Link>
        <span className="text-gray-400 text-lg">&gt;</span>
        <span>Notes & Files</span>
      </h1>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
          <div>
            <p className="text-[12px] uppercase tracking-[0.2em] text-[#53B4E4] font-extrabold mb-2">Patient Archive</p>
            <h2 className="text-[26px] font-extrabold text-gray-900 leading-tight">
              {patient.patientCode}-{patient.name}
            </h2>
            <p className="text-[14px] text-gray-500 mt-2">All doctor notes and attachments in one place.</p>
          </div>

          <div className="grid grid-cols-3 gap-3 min-w-[300px]">
            <div className="rounded-2xl bg-[#EEF8FD] p-4 text-center">
              <p className="text-[24px] font-extrabold text-[#2B8FBF] leading-none">{notes.length}</p>
              <p className="text-[11px] text-gray-600 mt-1 font-semibold uppercase tracking-wide">Entries</p>
            </div>
            <div className="rounded-2xl bg-[#F2F8EF] p-4 text-center">
              <p className="text-[24px] font-extrabold text-[#3B9A5D] leading-none">{notesWithText}</p>
              <p className="text-[11px] text-gray-600 mt-1 font-semibold uppercase tracking-wide">Notes</p>
            </div>
            <div className="rounded-2xl bg-[#FFF6EA] p-4 text-center">
              <p className="text-[24px] font-extrabold text-[#C98A3A] leading-none">{attachmentCount}</p>
              <p className="text-[11px] text-gray-600 mt-1 font-semibold uppercase tracking-wide">Files</p>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-[2rem] p-6 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-[18px] font-bold text-gray-900">Added Notes & Attachments</h2>
          <span className="text-[13px] text-gray-500 font-medium">{imageFiles} image files</span>
        </div>

        {notes.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-gray-300 p-8 text-center">
            <p className="text-gray-500 text-[14px]">No notes or files have been added for this patient yet.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4">
            {notes.map((item) => (
              <div key={item.id} className="rounded-2xl border border-gray-100 bg-[#FCFCFD] p-4">
                <div className="flex items-center justify-between mb-3">
                  <p className="text-[12px] text-gray-500 font-medium">{formatDateTime(item.createdAt)}</p>
                  {item.fileDataUrl && (
                    <a
                      href={item.fileDataUrl}
                      download={item.fileName || 'attachment'}
                      className="inline-flex items-center gap-2 text-[#4DA3D4] hover:text-[#2f8bbc] text-[13px] font-bold"
                    >
                      <Download size={16} strokeWidth={2.5} />
                      Download
                    </a>
                  )}
                </div>

                {item.noteText && (
                  <div className="rounded-xl border border-[#E7F2F9] bg-[#F7FCFF] p-3 mb-3">
                    <p className="text-[12px] font-bold text-[#2B8FBF] mb-1 inline-flex items-center gap-1">
                      <StickyNote size={14} />
                      Note
                    </p>
                    <p className="text-[14px] text-gray-800 leading-relaxed whitespace-pre-wrap">{item.noteText}</p>
                  </div>
                )}

                {getAttachments(item).length > 0 && (
                  <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
                    {getAttachments(item).map((attachment) => (
                      <div key={attachment.id} className="rounded-xl border border-gray-200 bg-white p-3">
                        {isImage(attachment.fileType) ? (
                          <div className="space-y-2">
                            <div className="flex items-center gap-2 text-gray-600 text-[13px] font-semibold">
                              <ImageIcon size={16} />
                              {attachment.fileName || 'Image attachment'}
                            </div>
                            {attachment.fileDataUrl ? (
                              <img
                                src={attachment.fileDataUrl}
                                alt={attachment.fileName || 'Uploaded note image'}
                                className="w-full h-56 object-cover rounded-lg bg-gray-50"
                              />
                            ) : (
                              <div className="h-56 rounded-lg bg-gray-50 flex items-center justify-center text-gray-400 text-[13px]">
                                Preview unavailable
                              </div>
                            )}
                          </div>
                        ) : (
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex items-center gap-2 text-gray-700 text-[13px] font-semibold min-w-0">
                              <FileText size={16} />
                              <span className="truncate">{attachment.fileName || 'Attachment'}</span>
                            </div>
                            {attachment.fileDataUrl && (
                              <a
                                href={attachment.fileDataUrl}
                                download={attachment.fileName || 'attachment'}
                                className="inline-flex items-center gap-1.5 text-[#4DA3D4] hover:text-[#2f8bbc] text-[12px] font-bold shrink-0"
                              >
                                <Download size={14} strokeWidth={2.5} />
                                Download
                              </a>
                            )}
                          </div>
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
    </div>
  );
};

export default PatientNotesView;
