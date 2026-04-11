import React, { useEffect, useRef, useState } from 'react';
import { useParams, Link, useNavigate, useLocation } from 'react-router-dom';
import { Image as ImageIcon, Paperclip, X } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { addPatientNote } from '../api/patientNotesStorage';

const MOCK_SPECIALISTS = [];

const AddNotes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  // ================= STATES =================
  const [noteText, setNoteText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [showNoteSuccessPopup, setShowNoteSuccessPopup] = useState(false);
  const [showNoteErrorPopup, setShowNoteErrorPopup] = useState(false);
  const [noteErrorMessage, setNoteErrorMessage] = useState('Please enter a text note or attach a document before submitting.');

  const [specialistName, setSpecialistName] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);
  const [isSpecialistSelected, setIsSpecialistSelected] = useState(false); 
  
  const [showReferSuccessPopup, setShowReferSuccessPopup] = useState(false);
  const [showReferErrorPopup, setShowReferErrorPopup] = useState(false);
  const [referErrorMessage, setReferErrorMessage] = useState('');
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);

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

  const filteredSpecialists = MOCK_SPECIALISTS.filter(spec => 
    spec.toLowerCase().includes(specialistName.toLowerCase())
  );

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
    if (noteText.trim() === '' && attachments.length === 0) {
      setNoteErrorMessage('Please enter a text note or attach a document before submitting.');
      setShowNoteErrorPopup(true);
    } else {
      try {
        await addPatientNote({
          patientId: id,
          patientName: patient?.name,
          noteText,
          attachments,
        });
        setShowNoteSuccessPopup(true);
      } catch (_) {
        setNoteErrorMessage('Failed to save note. Please try again.');
        setShowNoteErrorPopup(true);
      }
    }
  };

  const handleReferClick = () => {
    if (!isSpecialistSelected) {
      if (specialistName.trim() === '') {
        setReferErrorMessage("Please search and select a valid specialist.");
      } else {
        setReferErrorMessage("This specialist doesn't exist in the system. Please select a valid option.");
      }
      setShowReferErrorPopup(true);
    } else {
      setShowReferSuccessPopup(true);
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
      {/* CHANGED: Removed pb-10 and set gap-6 so it perfectly fits the screen height */}
      <div className="flex flex-col gap-6 h-full">
        
        {/* ================= HEADER / BREADCRUMB ================= */}
        <h1 className="text-[24px] font-bold text-gray-900 tracking-tight flex items-center gap-2 shrink-0">
          <Link to={breadcrumbPath} className="text-gray-600 hover:text-gray-900 transition-colors">{breadcrumbLabel}</Link> 
          <span className="text-gray-400 text-lg">&gt;</span> 
          <Link to={`/doctor/patients/${id}`} state={breadcrumbState} className="text-gray-600 hover:text-gray-900 transition-colors">
            {patient.patientCode}-{patient.name}
          </Link>
          <span className="text-gray-400 text-lg">&gt;</span> 
          <span>Add Notes</span>
        </h1>

        {/* ================= ADD NOTES AREA ================= */}
        {/* CHANGED: Replaced min-h with flex-1 min-h-0. It will automatically stretch to fill exactly the empty space! */}
        <div className="bg-white rounded-[2rem] p-8 shadow-[4px_0_20px_rgba(0,0,0,0.05)] flex flex-col flex-1 min-h-0">
          <div className="relative flex-1 flex flex-col mb-6">
            <textarea 
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder="Enter Notes" 
              className="flex-1 w-full bg-transparent outline-none resize-none text-gray-800 placeholder-gray-400 text-[15px] pr-24 pt-1"
            ></textarea>
            
            <input type="file" accept="image/*" multiple ref={imageInputRef} onChange={handleImageChange} className="hidden" />
            <input type="file" accept=".pdf,.doc,.docx,.txt" multiple ref={fileInputRef} onChange={handleFileChange} className="hidden" />

            <div className="absolute top-0 right-0 flex gap-4 text-gray-400">
                <button onClick={handleImageClick} className="hover:text-[#4DA3D4] transition-colors outline-none p-1" title="Upload Image">
                  <ImageIcon size={22} strokeWidth={2} />
                </button>
                <button onClick={handleFileClick} className="hover:text-[#4DA3D4] transition-colors outline-none p-1" title="Attach Document">
                  <Paperclip size={22} strokeWidth={2} />
                </button>
            </div>
          </div>

          <div className="flex justify-between items-center mt-auto pt-4 shrink-0">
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
              onClick={handleAddNotesClick}
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-8 py-2.5 rounded-lg font-bold text-[13px] transition-colors shadow-sm outline-none shrink-0"
            >
              Add Notes
            </button>
          </div>
        </div>

        {/* ================= REFER A SPECIALIST ================= */}
        {/* CHANGED: Added shrink-0 so it never gets squished by the box above it */}
        <div className="shrink-0">
          <h3 className="text-[18px] font-bold text-gray-900 mb-4 tracking-tight">Refer a Specialist</h3>
          
          <div className="relative" ref={dropdownRef}>
            <div className="bg-white rounded-full shadow-[4px_0_20px_rgba(0,0,0,0.05)] p-1.5 flex items-center relative z-10">
              <input 
                type="text" 
                value={specialistName}
                onChange={(e) => {
                  setSpecialistName(e.target.value);
                  setIsSpecialistSelected(false); 
                  setShowDropdown(true); 
                }}
                onFocus={() => setShowDropdown(true)}
                onBlur={() => setShowDropdown(false)}
                placeholder="Search Specialist" 
                className="flex-1 bg-transparent outline-none px-6 text-[15px] text-gray-800 placeholder-gray-400"
              />
              <button 
                onClick={handleReferClick}
                className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white px-10 py-2.5 rounded-full font-bold text-[13px] transition-colors shadow-sm outline-none shrink-0"
              >
                Refer
              </button>
            </div>

            {/* Dropdown Menu - Already has max-h-48 and overflow-y-auto, so it scrolls internally! */}
            {showDropdown && specialistName && (
              <ul className="absolute bottom-full mb-2 left-0 right-0 bg-white rounded-2xl shadow-[0_-8px_30px_rgb(0,0,0,0.1)] border border-gray-100 max-h-48 overflow-y-auto z-20 py-2">
                {filteredSpecialists.length > 0 ? (
                  filteredSpecialists.map((spec, index) => (
                    <li 
                      key={index}
                      onMouseDown={(e) => {
                        e.preventDefault(); 
                        setSpecialistName(spec);
                        setIsSpecialistSelected(true); 
                        setShowDropdown(false);
                      }}
                      className="px-6 py-2.5 text-[14px] text-gray-700 hover:bg-gray-50 hover:text-[#4DA3D4] cursor-pointer transition-colors"
                    >
                      {spec}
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
              }} 
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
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
            <button onClick={() => setShowNoteErrorPopup(false)} className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none">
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
              }} 
              className="bg-[#53B4E4] hover:bg-[#53B4E4] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none"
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
            <button onClick={() => setShowReferErrorPopup(false)} className="bg-[#D84B4B] hover:bg-[#b83b3b] text-white w-[200px] py-3 rounded-xl font-bold text-[15px] transition-colors shadow-sm outline-none">
              Try Again
            </button>
          </div>
        </div>
      )}
    </>
  );
};

export default AddNotes;