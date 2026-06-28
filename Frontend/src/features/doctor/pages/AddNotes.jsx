import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Image as ImageIcon, Paperclip, X, FileText, Users, Search, User, CheckCircle, ArrowLeft } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { createConsultationVisit, addVisitNote } from '../api/patientVisitsApi';
import { getReferableDoctors, createDoctorReferral } from '../api/doctorReferralsApi';
import { formatDoctorDisplayName } from '../utils/doctorName';

const AddNotes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // ================= STATES =================
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [visitId, setVisitId] = useState(location.state?.visitId || null);

  const [noteText, setNoteText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);
  const [lastSavedNoteFingerprint, setLastSavedNoteFingerprint] = useState('');
  const [showNoteSuccessPopup, setShowNoteSuccessPopup] = useState(false);
  const [showNoteErrorPopup, setShowNoteErrorPopup] = useState(false);
  const [noteErrorMessage, setNoteErrorMessage] = useState('Please enter a text note or attach a document before submitting.');

  const [specialistName, setSpecialistName] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSpecialistSelected, setIsSpecialistSelected] = useState(false); 
  const [selectedSpecialist, setSelectedSpecialist] = useState(null);
  const [referableDoctors, setReferableDoctors] = useState([]);
  const [isSubmittingReferral, setIsSubmittingReferral] = useState(false);
  const [showReferSuccessPopup, setShowReferSuccessPopup] = useState(false);
  const [showReferErrorPopup, setShowReferErrorPopup] = useState(false);
  const [referErrorMessage, setReferErrorMessage] = useState('');

  const breadcrumbLabel = location.state?.fromLabel || 'Patients';
  const breadcrumbPath = location.state?.fromPath || '/doctor/patients';
  const breadcrumbState = {
    fromLabel: breadcrumbLabel,
    fromPath: breadcrumbPath
  };
  
  // ================= REFS =================
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const loadPatient = async () => {
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
      } catch (loadError) {
        setPatient(null);
      } finally {
        setLoading(false);
      }
    };

    loadPatient();
  }, [id]);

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
    const createVisitIfNeeded = async () => {
      if (visitId || !patient?.patientCode || !doctor?.doctorCode) {
        return;
      }

      try {
        const visit = await createConsultationVisit({
          patientCode: patient.patientCode,
          doctorCode: doctor.doctorCode,
          visitType: 'consultation'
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

  useEffect(() => {
    const handler = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  const filteredSpecialists = referableDoctors.filter((doc) => {
    const query = specialistName.toLowerCase().trim();
    if (!query) return true;
    const docName = (doc.doctorName || '').toLowerCase();
    const docCode = (doc.doctorCode || '').toLowerCase();
    const specialization = (doc.specialization || '').toLowerCase();
    return docName.includes(query) || docCode.includes(query) || specialization.includes(query);
  });

  // ================= HANDLERS =================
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

    if (noteText.trim() === '' && attachments.length === 0) {
      setNoteErrorMessage('Please enter a text note or attach a document before submitting.');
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
        noteText: noteText.trim(),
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
        noteText: noteText.trim(),
        attachments: attachmentPayload,
      });
      setLastSavedNoteFingerprint(nextFingerprint);
      setShowNoteSuccessPopup(true);
    } catch {
      setNoteErrorMessage('Failed to save note. Please try again.');
      setShowNoteErrorPopup(true);
    } finally {
      setIsSubmittingNote(false);
    }
  };

  const handleReferClick = async () => {
    if (!isSpecialistSelected) {
      if (specialistName.trim() === '') {
        setReferErrorMessage("Please search and select a valid specialist.");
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
        notes: noteText?.trim() || null,
        visitId,
      });
      setShowReferSuccessPopup(true);
    } catch (error) {
      const apiMessage = error?.response?.data?.message;
      setReferErrorMessage(apiMessage || 'Failed to send referral. Please try again.');
      setShowReferErrorPopup(true);
    } finally {
      setIsSubmittingReferral(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Loading Patient...</h2>
      </div>
    );
  }

  if (!patient) {
    return (
      <div className="flex flex-col items-center justify-center h-full">
        <h2 className="text-2xl font-bold text-gray-900 mb-4">Patient Not Found</h2>
        <Link to={breadcrumbPath} className="text-[#4DA3D4] hover:underline font-medium">Return to Previous Page</Link>
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-6 h-full pb-8">
        
        {/* ================= HEADER / BREADCRUMB ================= */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 shrink-0">
          <h1 className="text-[24px] font-bold text-gray-900 tracking-tight flex items-center gap-2">
            {breadcrumbLabel !== 'Patient Details' && (
              <>
                <Link to={breadcrumbPath} className="text-gray-600 hover:text-gray-900 transition-colors">{breadcrumbLabel}</Link> 
                <span className="text-gray-400 text-lg">&gt;</span> 
              </>
            )}
            <Link to={`/doctor/patients/${id}`} state={location.state?.patientDetailsBreadcrumb || breadcrumbState} className="text-gray-600 hover:text-gray-900 transition-colors">
              Patient Files
            </Link>
            <span className="text-gray-400 text-lg">&gt;</span> 
            <span>Add Notes</span>
          </h1>
        </div>

        {/* ================= PATIENT IDENTITY STRIP ================= */}
        <div className="bg-white rounded-2xl border border-gray-255 shadow-sm p-4 flex justify-between items-center gap-4 shrink-0 border-gray-200">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden bg-[#061E8A]/10 flex items-center justify-center shrink-0 border border-gray-200">
              <img 
                src={`https://randomuser.me/api/portraits/${patient.sex === 'Male' ? 'men' : 'women'}/${String(patient.id).replace(/\D/g, '') % 90}.jpg`} 
                alt={patient.name} 
                className="w-full h-full object-cover"
                onError={(e) => { e.target.style.display = 'none'; }}
              />
            </div>
            <div>
              <p className="text-[14.5px] font-extrabold text-gray-900 leading-tight">{patient.name}</p>
              <p className="text-[11.5px] text-gray-400 font-semibold mt-0.5">
                ID: #{patient.patientCode} • Age: {patient.age} • {patient.sex}
              </p>
            </div>
          </div>
        </div>

        {/* ================= TWO-COLUMN GRID ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-5 items-start">
          
          {/* LEFT COLUMN: Clinical Notes and Referrals */}
          <div className="flex flex-col gap-5">
            
            {/* ── CLINICAL NOTES CARD ── */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                  <FileText size={15} className="text-[#061E8A]" />
                </div>
                <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Clinical Notes</h2>
              </div>

              <div className="relative bg-[#F7F9FF] border border-gray-150 rounded-xl p-4 min-h-[220px] flex flex-col justify-between">
                <textarea 
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  placeholder="Enter medical notes, observations, diagnosis summary, or comments..." 
                  className="w-full bg-transparent outline-none resize-none text-[13.5px] text-gray-800 placeholder-gray-400 font-medium leading-relaxed"
                  rows="8"
                ></textarea>
                
                <input type="file" accept="image/*" multiple ref={imageInputRef} onChange={handleImageChange} className="hidden" />
                <input type="file" accept=".pdf,.doc,.docx,.txt" multiple ref={fileInputRef} onChange={handleFileChange} className="hidden" />

                <div className="flex justify-between items-center mt-4 pt-3 border-t border-gray-100">
                  <div className="flex flex-wrap gap-2 max-w-[70%]">
                    {attachments.map((item) => (
                      <span
                        key={item.id}
                        className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-[#F1F8FD] text-[#2B8FBF] text-[12px] font-semibold"
                      >
                        <span className="max-w-[150px] truncate">{item.file.name}</span>
                        <button
                          type="button"
                          onClick={() => handleRemoveAttachment(item.id)}
                          className="text-[#2B8FBF] hover:text-[#1F6F95] outline-none"
                          title="Remove attachment"
                        >
                          <X size={13} strokeWidth={2.5} />
                        </button>
                      </span>
                    ))}
                  </div>
                  <div className="flex gap-3 text-gray-400 shrink-0">
                    <button type="button" onClick={handleImageClick} className="hover:text-[#4DA3D4] transition-colors outline-none p-1" title="Upload Image">
                      <ImageIcon size={20} strokeWidth={2} />
                    </button>
                    <button type="button" onClick={handleFileClick} className="hover:text-[#4DA3D4] transition-colors outline-none p-1" title="Attach Document">
                      <Paperclip size={20} strokeWidth={2} />
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {/* ── REFER A SPECIALIST CARD ── */}
            <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-6 flex flex-col gap-5">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                  <Users size={15} className="text-[#061E8A]" />
                </div>
                <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Refer a Specialist</h2>
              </div>

              <div className="relative" ref={dropdownRef}>
                <label className="text-[11px] text-gray-400 font-semibold uppercase tracking-wider block mb-2">Select Specialist</label>
                <div className="relative bg-[#F7F9FF] border border-gray-150 rounded-xl p-2.5 flex items-center">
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
                    placeholder="Search by specialty, code, or name..." 
                    className="w-full bg-transparent outline-none px-3 text-[13.5px] text-gray-800 placeholder-gray-400 font-medium"
                  />
                  <Search size={14} className="absolute right-4 text-gray-400 pointer-events-none" />
                </div>

                {showDropdown && specialistName && (
                  <ul className="absolute top-full left-0 right-0 mt-1 bg-white rounded-xl shadow-xl border border-gray-100 max-h-48 overflow-y-auto z-50 py-1.5">
                    {filteredSpecialists.length > 0 ? (
                      filteredSpecialists.map((doc) => (
                        <li 
                          key={doc.doctorCode}
                          onMouseDown={(e) => {
                            e.preventDefault(); 
                            setSpecialistName(`${doc.doctorCode} - ${formatDoctorDisplayName(doc.doctorName)}`);
                            setSelectedSpecialist(doc);
                            setIsSpecialistSelected(true); 
                            setShowDropdown(false);
                          }}
                          className="px-4 py-2 text-[13.5px] text-gray-700 hover:bg-[#F0F4FF] hover:text-[#061E8A] cursor-pointer transition-colors"
                        >
                          <span className="font-semibold">{doc.doctorCode}</span> - {formatDoctorDisplayName(doc.doctorName)}
                          {doc.specialization ? ` (${doc.specialization})` : ''}
                        </li>
                      ))
                    ) : (
                      <li className="px-4 py-2 text-[13.5px] text-gray-400 italic">
                        No specialist found matching "{specialistName}"
                      </li>
                    )}
                  </ul>
                )}
              </div>
            </div>

          </div>

          {/* RIGHT COLUMN: Note Summary and Guidelines */}
          <div className="flex flex-col gap-5">
            
            {/* Note Summary Card */}
            <div className="bg-[#061E8A] text-white rounded-2xl p-6 shadow-sm flex flex-col gap-6">
              <div>
                <h3 className="font-extrabold text-[15px] tracking-tight">Notes & Referral Summary</h3>
                <p className="text-white/60 text-[11px] font-semibold mt-1">Review your entries before saving</p>
              </div>

              <div className="flex flex-col gap-4 border-t border-b border-white/10 py-4 text-xs font-semibold">
                <div className="flex justify-between">
                  <span className="text-white/60">Note Length:</span>
                  <span>{noteText.trim().length} chars</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-white/60">Attachments:</span>
                  <span>{attachments.length} files</span>
                </div>
                <div className="flex flex-col gap-1 border-t border-white/5 pt-3">
                  <span className="text-white/60">Selected Specialist:</span>
                  <span className="truncate">
                    {isSpecialistSelected ? specialistName : 'None'}
                  </span>
                </div>
              </div>

              <div className="flex flex-col gap-3">
                <button
                  type="button"
                  onClick={handleAddNotesClick}
                  disabled={isSubmittingNote}
                  className="w-full bg-white text-[#061E8A] hover:bg-gray-100 py-2.5 rounded-xl font-bold text-[13px] transition-colors shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
                >
                  {isSubmittingNote ? 'Saving...' : 'Save Clinical Note'}
                </button>
                
                <button
                  type="button"
                  onClick={handleReferClick}
                  disabled={isSubmittingReferral || !isSpecialistSelected}
                  className="w-full bg-[#53B4E4] hover:bg-[#459ec7] text-white py-2.5 rounded-xl font-bold text-[13px] transition-colors shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
                >
                  {isSubmittingReferral ? 'Referring...' : 'Send Referral'}
                </button>

                <button
                  type="button"
                  onClick={() => navigate(`/doctor/patients/${id}`, { state: location.state?.patientDetailsBreadcrumb || breadcrumbState })}
                  className="w-full bg-transparent border border-white/20 hover:bg-white/10 text-white py-2.5 rounded-xl font-bold text-[13px] transition-colors outline-none cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            </div>

            {/* Note Guidelines Card */}
            <div className="bg-white rounded-2xl border border-gray-200 p-6 shadow-sm flex flex-col gap-4">
              <div className="flex items-center gap-2 text-[#061E8A]">
                <CheckCircle size={16} />
                <h4 className="font-extrabold text-[13.5px] text-gray-900">Clinical Guidelines</h4>
              </div>
              <ul className="text-gray-500 text-[12px] font-semibold space-y-2.5 list-disc pl-4 leading-relaxed">
                <li>Ensure patient observations are documented accurately.</li>
                <li>Verify attachments do not contain restricted format codes.</li>
                <li>Referrals dispatch immediately to target specialist dashboard.</li>
              </ul>
            </div>

          </div>

        </div>

      </div>

      {/* ================= MODALS ================= */}

      {/* 1. Note Success Modal */}
      {showNoteSuccessPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#00C853] text-[32px] font-extrabold tracking-tight mb-2">Success!</h2>
            <p className="text-gray-500 text-[15px] mb-8">Note added successfully</p>
            <button 
              onClick={() => {
                setShowNoteSuccessPopup(false);
                setNoteText('');
                setAttachments([]);
                navigate(`/doctor/patients/${id}`, {
                  state: location.state?.patientDetailsBreadcrumb || breadcrumbState
                });
              }} 
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none border-0 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* 2. Note Error Modal */}
      {showNoteErrorPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#D84B4B] text-[32px] font-extrabold tracking-tight mb-2">Failed!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center px-4">{noteErrorMessage}</p>
            <button onClick={() => setShowNoteErrorPopup(false)} className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none border-0 cursor-pointer">
              Try Again
            </button>
          </div>
        </div>
      )}

      {/* 3. Refer Success Modal */}
      {showReferSuccessPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#00C853] text-[32px] font-extrabold tracking-tight mb-2">Success!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center leading-tight">
              Reference sent to<br/>the Specialist successfully
            </p>
            <button 
              onClick={() => {
                setShowReferSuccessPopup(false);
                setSpecialistName('');
                setIsSpecialistSelected(false);
                setSelectedSpecialist(null);
              }} 
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none border-0 cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}

      {/* 4. Refer Error Modal */}
      {showReferErrorPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-gray-900/30 backdrop-blur-[1px]">
          <div className="bg-white rounded-[2rem] shadow-2xl flex flex-col items-center justify-center w-[450px] py-12 px-8 transform transition-all animate-in fade-in zoom-in duration-200">
            <h2 className="text-[#D84B4B] text-[32px] font-extrabold tracking-tight mb-2">Failed!</h2>
            <p className="text-gray-500 text-[15px] mb-8 text-center px-4">
              {referErrorMessage}
            </p>
            <button onClick={() => setShowReferErrorPopup(false)} className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none border-0 cursor-pointer">
              Try Again
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AddNotes;