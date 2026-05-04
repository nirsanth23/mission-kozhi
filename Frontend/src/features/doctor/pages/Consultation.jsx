import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Image as ImageIcon, Paperclip, X } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { createDoctorReferral, getReferableDoctors } from '../api/doctorReferralsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { addVisitNote, createConsultationVisit, saveVisitConsultation } from '../api/patientVisitsApi';
import { updateDoctorAppointment } from '../api/appointmentsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

// The main workspace where the doctor examines the patient, takes clinical notes, and saves diagnoses.

const Consultation = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const consultationActivityState = location.state?.consultationActivity || {};
  
  const draft = React.useMemo(() => {
    try {
      const stored = localStorage.getItem(`consultationDraft_${id}`);
      return stored ? JSON.parse(stored) : {};
    } catch {
      return {};
    }
  }, [id]);

  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [consultationNotes, setConsultationNotes] = useState(draft.consultationNotes || '');
  const [diagnosis, setDiagnosis] = useState(draft.diagnosis || '');
  const [submitted, setSubmitted] = useState(false);

  const [attachments, setAttachments] = useState([]);
  const [showNoteSuccessPopup, setShowNoteSuccessPopup] = useState(false);
  const [showNoteErrorPopup, setShowNoteErrorPopup] = useState(false);
  const [noteErrorMessage, setNoteErrorMessage] = useState('Please enter consultation notes or attach a document before submitting.');
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [lastSavedNoteFingerprint, setLastSavedNoteFingerprint] = useState('');

  const [specialistName, setSpecialistName] = useState(draft.specialistName || '');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSpecialistSelected, setIsSpecialistSelected] = useState(draft.isSpecialistSelected || false);
  const [showReferSuccessPopup, setShowReferSuccessPopup] = useState(false);
  const [showReferErrorPopup, setShowReferErrorPopup] = useState(false);
  const [referErrorMessage, setReferErrorMessage] = useState('');
  const [referableDoctors, setReferableDoctors] = useState([]);
  const [selectedSpecialist, setSelectedSpecialist] = useState(draft.selectedSpecialist || null);
  const [isSubmittingReferral, setIsSubmittingReferral] = useState(false);
  const [showEmptyConsultationModal, setShowEmptyConsultationModal] = useState(false);
  const [doctor, setDoctor] = useState(null);
  const [visitId, setVisitId] = useState(location.state?.visitId || null);
  const [prescriptionsHaveItems] = useState(Boolean(consultationActivityState.prescriptionsHaveItems));
  const [testsHaveItems] = useState(Boolean(consultationActivityState.testsHaveItems));
  const [notesHaveContent, setNotesHaveContent] = useState(Boolean(consultationActivityState.notesHaveContent));
  const [referralHasBeenSent, setReferralHasBeenSent] = useState(Boolean(consultationActivityState.referralHasBeenSent));

  const hasConsultationActivity = () => (
    prescriptionsHaveItems ||
    testsHaveItems ||
    notesHaveContent ||
    referralHasBeenSent
  );

  useEffect(() => {
    const newDraft = {
      consultationNotes,
      diagnosis,
      specialistName,
      isSpecialistSelected,
      selectedSpecialist
    };
    localStorage.setItem(`consultationDraft_${id}`, JSON.stringify(newDraft));
  }, [consultationNotes, diagnosis, specialistName, isSpecialistSelected, selectedSpecialist, id]);

  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const loadPatient = async () => {
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
      } catch {
        setPatient(null);
      } finally {
        setLoading(false);
      }
    };

    loadPatient();
  }, [id]);

  useEffect(() => {
    const loadReferableDoctors = async () => {
      try {
        const doctors = await getReferableDoctors();
        setReferableDoctors(Array.isArray(doctors) ? doctors : []);
      } catch {
        setReferableDoctors([]);
      }
    };

    loadReferableDoctors();
  }, []);

  useEffect(() => {
    const loadDoctor = async () => {
      try {
        const data = await getDoctorProfile();
        setDoctor(data);
      } catch {
        setDoctor(null);
      }
    };

    loadDoctor();
  }, []);

  useEffect(() => {
    const createVisitIfNeeded = async () => {
      if (visitId || !patient?.patientCode || !doctor?.doctorCode) {
        return;
      }

      try {
        const isFromAppointments = location.state?.fromPath === '/doctor/appointments';
        const visit = await createConsultationVisit({
          patientCode: patient.patientCode,
          doctorCode: doctor.doctorCode,
          visitType: isFromAppointments ? 'appointment' : 'consultation'
        });
        if (visit?.visitId) {
          setVisitId(visit.visitId);
        }
      } catch {
        setNoteErrorMessage('Failed to start consultation visit. Please refresh and try again.');
        setShowNoteErrorPopup(true);
      }
    };

    createVisitIfNeeded();
  }, [visitId, patient?.patientCode, doctor?.doctorCode]);

  const breadcrumbState = location.state || {};
  const breadcrumbLabel = breadcrumbState?.fromLabel || 'Patients';
  const breadcrumbPath = breadcrumbState?.fromPath || '/doctor/patients';
  const patientDetailsPath = `/doctor/patients/${id}`;
  const patientDetailsLabel = patient?.patientCode && patient?.name
    ? `${patient.patientCode}-${patient.name}`
    : 'Patient Details';

  const filteredSpecialists = referableDoctors.filter((doctor) => {
    const query = specialistName.toLowerCase().trim();
    if (!query) {
      return true;
    }

    const doctorName = (doctor.doctorName || '').toLowerCase();
    const doctorCode = (doctor.doctorCode || '').toLowerCase();
    const specialization = (doctor.specialization || '').toLowerCase();
    return doctorName.includes(query) || doctorCode.includes(query) || specialization.includes(query);
  });

  const handleImageClick = () => imageInputRef.current?.click();
  const handleFileClick = () => fileInputRef.current?.click();

  const addAttachmentFiles = (fileList, attachmentType) => {
    const incomingFiles = Array.from(fileList || []);
    if (incomingFiles.length === 0) {
      return;
    }

    const nextAttachments = incomingFiles.map((file) => ({
      id: `${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      file,
      attachmentType,
    }));

    setAttachments((current) => [...current, ...nextAttachments]);
  };

  const handleImageChange = (event) => {
    addAttachmentFiles(event.target.files, 'image');
    event.target.value = '';
  };

  const handleFileChange = (event) => {
    addAttachmentFiles(event.target.files, 'document');
    event.target.value = '';
  };

  const handleRemoveAttachment = (attachmentId) => {
    setAttachments((current) => current.filter((item) => item.id !== attachmentId));
  };

  const handleAddNotesClick = async () => {
    if (isSubmittingNote) {
      return;
    }

    if (consultationNotes.trim() === '' && attachments.length === 0) {
      setNoteErrorMessage('Please enter consultation notes or attach a document before submitting.');
      setShowNoteErrorPopup(true);
      return;
    }

    try {
      setIsSubmittingNote(true);

      if (!visitId) {
        throw new Error('visit_unavailable');
      }

      const toDataUrl = (file) => new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error('file_read_error'));
        reader.readAsDataURL(file);
      });

      const attachmentPayload = await Promise.all(
        attachments
          .filter((item) => item?.file)
          .map(async (item) => ({
            fileName: item.file.name,
            fileType: item.file.type || null,
            fileDataUrl: await toDataUrl(item.file),
          }))
      );

      const nextFingerprint = JSON.stringify({
        noteText: consultationNotes.trim(),
        attachments: attachmentPayload.map((item) => ({
          fileName: item.fileName,
          fileType: item.fileType,
          fileDataUrl: item.fileDataUrl,
        })),
      });

      if (lastSavedNoteFingerprint === nextFingerprint) {
        setNoteErrorMessage('This note has already been saved.');
        setShowNoteErrorPopup(true);
        return;
      }

      await addVisitNote(visitId, {
        noteText: consultationNotes.trim(),
        attachments: attachmentPayload,
      });
      setLastSavedNoteFingerprint(nextFingerprint);
      setNotesHaveContent(true);
      setShowNoteSuccessPopup(true);
    } catch {
      setNoteErrorMessage('Failed to save notes. Please try again.');
      setShowNoteErrorPopup(true);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleReferClick = async () => {
    if (!isSpecialistSelected) {
      if (specialistName.trim() === '') {
        setReferErrorMessage('Please search and select a valid specialist.');
      } else {
        setReferErrorMessage("This specialist doesn't exist in the system. Please select a valid option.");
      }
      setShowReferErrorPopup(true);
      return;
    }

    const patientCode = patient?.patientCode || patient?.id;
    const patientName = patient?.fullName || patient?.name;
    if (!patientCode || !patientName || !selectedSpecialist?.doctorCode || !visitId) {
      setReferErrorMessage('Missing patient or doctor details for referral. Please try again.');
      setShowReferErrorPopup(true);
      return;
    }

    try {
      setIsSubmittingReferral(true);
      await createDoctorReferral({
        patientCode,
        patientName,
        toDoctorCode: selectedSpecialist.doctorCode,
        notes: consultationNotes?.trim() || null,
        visitId,
      });
      setReferralHasBeenSent(true);
      setShowReferSuccessPopup(true);
    } catch (error) {
      const apiMessage = error?.response?.data?.message;
      setReferErrorMessage(apiMessage || 'Failed to send referral. Please try again.');
      setShowReferErrorPopup(true);
    } finally {
      setIsSubmittingReferral(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!hasConsultationActivity()) {
      setShowEmptyConsultationModal(true);
      return;
    }

    if (!visitId) {
      setNoteErrorMessage('Consultation visit is not ready yet. Please wait a moment and try again.');
      setShowNoteErrorPopup(true);
      return;
    }

    try {
      await saveVisitConsultation(visitId, {
        diagnosis,
        status: 'completed',
      });

      const ongoingData = JSON.parse(localStorage.getItem('ongoingConsultation') || '{}');
      const appointmentId = location.state?.appointmentId || ongoingData.appointmentId;
      
      if (appointmentId) {
        await updateDoctorAppointment(appointmentId, { status: 'completed' }).catch((err) => {
          console.error('Failed to mark appointment as completed:', err);
        });
      }

      localStorage.removeItem('ongoingConsultation');
      localStorage.removeItem(`consultationDraft_${id}`);
      window.dispatchEvent(new Event('consultationStatusChanged'));

      setSubmitted(true);
      setTimeout(() => {
        navigate(patientDetailsPath, { state: breadcrumbState });
      }, 1500);
    } catch {
      setNoteErrorMessage('Failed to save consultation. Please try again.');
      setShowNoteErrorPopup(true);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Loading...</h2>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h2>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6 pb-10">
      
      {/* ================= HEADER ================= */}
      <div className="flex justify-between items-center">
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight flex items-center gap-2 shrink-0">
          <Link to={breadcrumbPath} className="text-gray-600 hover:text-gray-900 transition-colors">{breadcrumbLabel}</Link>
          <span className="text-gray-400 text-lg">&gt;</span>
          <Link
            to={patientDetailsPath}
            state={{ fromLabel: breadcrumbLabel, fromPath: breadcrumbPath }}
            className="text-gray-600 hover:text-gray-900 transition-colors"
          >
            {patientDetailsLabel}
          </Link>
          <span className="text-gray-400 text-lg">&gt;</span>
          <span>Consultation</span>
        </h1>
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => navigate(`/doctor/patients/${patient.id}/prescribe`, { state: { fromLabel: 'Consultation', fromPath: location.pathname, visitId, consultationActivity: { prescriptionsHaveItems, testsHaveItems, notesHaveContent, referralHasBeenSent } } })}
            className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none"
          >
            Prescribe
          </button>
          <button
            type="button"
            onClick={() => navigate(`/doctor/patients/${patient.id}/request-test`, { state: { fromLabel: 'Consultation', fromPath: location.pathname, visitId, consultationActivity: { prescriptionsHaveItems, testsHaveItems, notesHaveContent, referralHasBeenSent } } })}
            className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-6 py-2 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none"
          >
            Request Test
          </button>
        </div>
      </div>

      {/* ================= CONSULTATION FORM ================= */}
      <form onSubmit={handleSubmit} className="flex flex-col gap-6">
        
        {/* ================= PATIENT INFO CARD ================= */}
        <div className="bg-white rounded-[2rem] p-8 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col md:flex-row gap-8">
          
          {/* Left Side: Avatar & Name */}
          <div className="flex flex-col items-center justify-center pr-8 md:border-r border-gray-200 shrink-0">
            <div className="w-[100px] h-[100px] rounded-full overflow-hidden bg-gray-200 mb-4 shadow-sm">
              <img 
                src={`https://randomuser.me/api/portraits/${patient.sex === 'Male' ? 'men' : 'women'}/${String(patient.id).replace(/\D/g, '') % 90}.jpg`} 
                alt="Patient" 
                className="w-full h-full object-cover"
              />
            </div>
            <h2 className="font-bold text-[14px] text-gray-900 text-center">{patient.fullName}</h2>
            <p className="text-gray-500 text-[12px] mt-1 text-center">{patient.patientCode}</p>
          </div>

          {/* Right Side: Details Grid */}
          <div className="flex-1">
            <div className="grid grid-cols-2 lg:grid-cols-3 gap-y-6 gap-x-4">
              <div>
                <p className="text-gray-500 text-[12px] mb-1">Age</p>
                <p className="font-bold text-[13px] text-gray-900">{patient.age ? `${patient.age} years` : 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-[12px] mb-1">Sex</p>
                <p className="font-bold text-[13px] text-gray-900">{patient.sex || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-[12px] mb-1">Blood Type</p>
                <p className="font-bold text-[13px] text-gray-900">{patient.blood || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-[12px] mb-1">Department</p>
                <p className="font-bold text-[13px] text-gray-900">{patient.department || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-[12px] mb-1">Status</p>
                <p className="font-bold text-[13px] text-gray-900">{patient.status || 'N/A'}</p>
              </div>
              <div>
                <p className="text-gray-500 text-[12px] mb-1">Bed Number</p>
                <p className="font-bold text-[13px] text-gray-900">{patient.bedNumber || 'N/A'}</p>
              </div>
            </div>
          </div>
        </div>

        {/* ================= CONSULTATION FIELDS ================= */}
        <div className="bg-white rounded-[2rem] p-8 shadow-[4px_0_20px_rgba(0,0,0,0.05)]">
          
          {/* Diagnosis Field */}
          <div className="mb-8">
            <label className="block text-[14px] font-bold text-gray-900 mb-3">
              Diagnosis
            </label>
            <textarea
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              placeholder="Enter diagnosis findings..."
              className="w-full bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 text-[13px] outline-none focus:ring-2 focus:ring-[#4DA3D4]/20 focus:border-[#4DA3D4] transition-all resize-none"
              rows="5"
            />
          </div>

          {/* Consultation Notes Field */}
          <div className="mb-8">
            <label className="block text-[14px] font-bold text-gray-900 mb-3">
              Consultation Notes
            </label>
            <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3">
              <div className="relative flex flex-col mb-4">
                <textarea
                  value={consultationNotes}
                  onChange={(e) => setConsultationNotes(e.target.value)}
                  placeholder="Enter consultation notes, observations, and recommendations..."
                  className="w-full bg-transparent outline-none text-[13px] text-gray-900 placeholder-gray-400 resize-none pr-20"
                  rows="8"
                />

                <input type="file" accept="image/*" multiple ref={imageInputRef} onChange={handleImageChange} className="hidden" />
                <input type="file" accept=".pdf,.doc,.docx,.txt" multiple ref={fileInputRef} onChange={handleFileChange} className="hidden" />

                <div className="absolute top-0 right-0 flex gap-3 text-gray-400">
                  <button type="button" onClick={handleImageClick} className="hover:text-[#4DA3D4] transition-colors outline-none p-1" title="Upload Image">
                    <ImageIcon size={20} strokeWidth={2} />
                  </button>
                  <button type="button" onClick={handleFileClick} className="hover:text-[#4DA3D4] transition-colors outline-none p-1" title="Attach Document">
                    <Paperclip size={20} strokeWidth={2} />
                  </button>
                </div>
              </div>

              <div className="flex justify-between items-center pt-4 border-t border-gray-200">
                <div className="flex flex-wrap gap-2 max-w-[70%]">
                  {attachments.map((item) => (
                    <span
                      key={item.id}
                      className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1F8FD] text-[#2B8FBF] text-[12px] font-semibold"
                    >
                      <span className="max-w-[180px] truncate">{item.file.name}</span>
                      <button
                        type="button"
                        onClick={() => handleRemoveAttachment(item.id)}
                        className="text-[#2B8FBF] hover:text-[#1F6F95]"
                        title="Remove attachment"
                      >
                        <X size={14} strokeWidth={2.5} />
                      </button>
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={handleAddNotesClick}
                  disabled={isSubmittingNote}
                  className="bg-[#53B4E4] hover:bg-[#53B4E4] disabled:opacity-60 disabled:cursor-not-allowed text-white px-8 py-2.5 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none shrink-0"
                >
                  {isSubmittingNote ? 'Saving...' : 'Add Notes'}
                </button>
              </div>
            </div>
          </div>

          {/* Refer Flow */}
          <div className="mb-8">
            <h3 className="text-[16px] font-bold text-gray-900 mb-4 tracking-tight">Refer a Specialist</h3>

            <div className="relative" ref={dropdownRef}>
              <div className="bg-white rounded-full shadow-[4px_0_20px_rgba(0,0,0,0.05)] p-1.5 flex items-center relative z-10 border border-gray-100">
                <input
                  type="text"
                  value={specialistName}
                  onChange={(e) => {
                    setSpecialistName(e.target.value);
                    setSelectedSpecialist(null);
                    setIsSpecialistSelected(false);
                    setShowDropdown(true);
                  }}
                  onFocus={() => setShowDropdown(true)}
                  onBlur={() => setShowDropdown(false)}
                  placeholder="Search Specialist"
                  className="flex-1 bg-transparent outline-none px-6 text-[14px] text-gray-800 placeholder-gray-400"
                />
                <button
                  type="button"
                  onClick={handleReferClick}
                  disabled={isSubmittingReferral}
                  className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-10 py-2.5 rounded-full font-bold text-[13px] transition-colors shadow-sm outline-none shrink-0"
                >
                  {isSubmittingReferral ? 'Referring...' : 'Refer'}
                </button>
              </div>

              {showDropdown && specialistName && (
                <ul className="absolute top-full mt-2 left-0 right-0 bg-white rounded-2xl shadow-[0_8px_30px_rgb(0,0,0,0.1)] border border-gray-100 max-h-48 overflow-y-auto z-20 py-2">
                  {filteredSpecialists.length > 0 ? (
                    filteredSpecialists.map((doctor) => (
                      <li
                        key={doctor.doctorCode}
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setSpecialistName(`${doctor.doctorCode} - ${formatDoctorDisplayName(doctor.doctorName)}`);
                          setSelectedSpecialist(doctor);
                          setIsSpecialistSelected(true);
                          setShowDropdown(false);
                        }}
                        className="px-6 py-2.5 text-[14px] text-gray-700 hover:bg-gray-50 hover:text-[#4DA3D4] cursor-pointer transition-colors"
                      >
                        <span className="font-semibold">{doctor.doctorCode}</span> - {formatDoctorDisplayName(doctor.doctorName)}
                        {doctor.specialization ? ` (${doctor.specialization})` : ''}
                      </li>
                    ))
                  ) : (
                    <li className="px-6 py-3 text-[14px] text-gray-400 italic">
                      No specialist found matching "{specialistName}"
                    </li>
                  )}
                </ul>
              )}
            </div>
          </div>

          {/* Success Message */}
          {submitted && (
            <div className="mb-6 p-4 bg-[#D9FADF] border border-[#3BB54A] rounded-xl">
              <p className="text-[#3BB54A] text-[13px] font-bold">Consultation saved successfully!</p>
            </div>
          )}

          {/* Buttons */}
          <div className="flex justify-end gap-4 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={() => navigate(breadcrumbPath)}
              className="bg-gray-100 hover:bg-gray-200 text-gray-900 px-8 py-2.5 rounded-lg font-bold text-[13px] transition-colors outline-none"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="bg-[#53B4E4] hover:bg-[#3a8fb8] text-white px-8 py-2.5 rounded-lg font-bold text-[13px] transition-colors outline-none"
            >
              Save Consultation
            </button>
          </div>
        </div>
      </form>

      {showNoteSuccessPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8">
            <h2 className="text-[#00C853] text-[32px] font-extrabold tracking-tight mb-2">Success!</h2>
            <p className="text-gray-500 text-[15px] mb-8">Note added successfully</p>
            <button
              type="button"
              onClick={() => {
                setShowNoteSuccessPopup(false);
                setConsultationNotes('');
                setAttachments([]);
                setLastSavedNoteFingerprint('');
              }}
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showNoteErrorPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8">
            <h2 className="text-[#D84B4B] text-[32px] font-extrabold tracking-tight mb-2">Failed!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center px-4">{noteErrorMessage}</p>
            <button
              type="button"
              onClick={() => setShowNoteErrorPopup(false)}
              className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {showReferSuccessPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8">
            <h2 className="text-[#00C853] text-[32px] font-extrabold tracking-tight mb-2">Success!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center leading-tight">
              Reference sent to<br />the Specialist successfully
            </p>
            <button
              type="button"
              onClick={() => {
                setShowReferSuccessPopup(false);
                setSpecialistName('');
                setIsSpecialistSelected(false);
              }}
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {showReferErrorPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8">
            <h2 className="text-[#D84B4B] text-[32px] font-extrabold tracking-tight mb-2">Failed!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center px-4">{referErrorMessage}</p>
            <button
              type="button"
              onClick={() => setShowReferErrorPopup(false)}
              className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

      {showEmptyConsultationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8">
            <h2 className="text-[#D84B4B] text-[32px] font-extrabold tracking-tight mb-2">Failed!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center px-4">
              Consultation cannot be saved empty. Please add notes, a referral, a prescription, or a test request first.
            </p>
            <button
              type="button"
              onClick={() => setShowEmptyConsultationModal(false)}
              className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
            >
              Try Again
            </button>
          </div>
        </div>
      )}

    </div>
  );
};

export default Consultation;
