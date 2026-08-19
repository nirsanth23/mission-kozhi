import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import { Image as ImageIcon, Paperclip, X, FileText, Plus, AlertCircle } from 'lucide-react';
import { getDoctorPatient } from '../api/patientsApi';
import { getDoctorProfile } from '../api/doctorProfileApi';
import { updatePatientAllergies } from '../api/patientsApi';
import { addClinicalNote } from '../api/clinicalNotesApi';
import Swal from '../utils/DoctorSwal';

const MedicalNotes = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  
  const [patient, setPatient] = useState(null);
  const [loading, setLoading] = useState(true);
  const [doctor, setDoctor] = useState(null);
  const [visitId, setVisitId] = useState(location.state?.visitId || null);
  const breadcrumbState = location.state?.patientDetailsBreadcrumb || {};

  const [noteText, setNoteText] = useState('');
  const [attachments, setAttachments] = useState([]);
  const [isSubmittingNote, setIsSubmittingNote] = useState(false);

  const [allergyText, setAllergyText] = useState('');
  const [isAllergyActive, setIsAllergyActive] = useState(false);

  
  const imageInputRef = useRef(null);
  const fileInputRef = useRef(null);

  useEffect(() => {
    const loadPatient = async () => {
      
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
        if (data.allergies) {
          setAllergyText(data.allergies);
          setIsAllergyActive(true);
        }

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
      } catch (err) {
        setDoctor(null);
      }
    };
    loadDoctor();
  }, []);

  const handleImageClick = () => {
    imageInputRef.current?.click();
  };

  const handleFileClick = () => {
    fileInputRef.current?.click();
  };

  const handleImageChange = (e) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        type: 'image'
      }));
      setAttachments(prev => [...prev, ...newFiles]);
    }
  };

  const handleFileChange = (e) => {
    if (e.target.files) {
      const newFiles = Array.from(e.target.files).map(file => ({
        id: Math.random().toString(36).substr(2, 9),
        file,
        type: 'document'
      }));
      setAttachments(prev => [...prev, ...newFiles]);
    }
  };

  const handleRemoveAttachment = (fileId) => {
    setAttachments(prev => prev.filter(item => item.id !== fileId));
  };

  const toBase64 = (file) => new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => resolve(reader.result);
    reader.onerror = error => reject(error);
  });

  const handleSaveClick = async () => {
    if (!noteText.trim() && attachments.length === 0 && !allergyText.trim()) {
      Swal.fire({ title: 'Validation Error', text: 'Please enter a text note, attach a document, or add an allergy before saving.', icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700', confirmButtonText: 'Try Again' });
      return;
    }

    try {
      setIsSubmittingNote(true);
      
      // Update allergies if modified
      if (isAllergyActive) {
        await updatePatientAllergies(id, allergyText.trim());
      }

      // Save Clinical Note only if there's note content or attachments
      if (noteText.trim() || attachments.length > 0) {
        const base64Attachments = await Promise.all(
          attachments.map(async (item) => {
            const b64 = await toBase64(item.file);
            return {
              fileName: item.file.name,
              fileType: item.file.type,
              fileData: b64,
            };
          })
        );

        await addClinicalNote(id, {
          notes: noteText?.trim() || null,
          attachments: base64Attachments
        });
      }
      
      Swal.fire({ title: 'Success', text: 'Information saved successfully!', icon: 'success', confirmColor: 'bg-[#059669] hover:bg-[#047857]' }).then(() => {
        navigate(`/doctor/patients/${id}`, { state: breadcrumbState });
      });
      
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to save information. Please try again.';
      Swal.fire({ title: 'Save Failed', text: msg, icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700', confirmButtonText: 'Try Again' });
    } finally {
      setIsSubmittingNote(false);
    }
  };

  if (loading) {
    return <div className="flex justify-center py-20 text-gray-500 font-medium">Loading details...</div>;
  }

  return (
    <div className="flex flex-col gap-6 w-full pb-10">
      
      {/* HEADER SECTION */}
      <div className="flex justify-between items-center">
        <div className="flex flex-col gap-1">
          <nav className="flex items-center gap-2 text-[12px] font-bold text-gray-400 tracking-wide uppercase">
            <button onClick={() => navigate('/doctor/patients')} className="hover:text-gray-600 transition-colors">Patients</button>
            <span className="text-gray-300">-</span>
            {patient && (
              <>
                <button onClick={() => navigate(`/doctor/patients/${id}`, { state: breadcrumbState })} className="hover:text-gray-600 transition-colors">
                  {patient.name}
                </button>
                <span className="text-gray-300">-</span> 
              </>
            )}
            <span className="text-[#061E8A]">Medical Notes</span>
          </nav>
          <h1 className="text-[26px] font-extrabold text-[#061E8A] tracking-tight leading-tight">
            Add Medical Notes
          </h1>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_300px] gap-3 items-start">
        
        {/* LEFT COLUMN: Clinical Notes */}
        <div className="flex flex-col gap-3">
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-4">
            <div className="flex items-center gap-2">
              <div className="w-7 h-7 rounded-lg bg-[#061E8A]/10 flex items-center justify-center shrink-0">
                <FileText size={15} className="text-[#061E8A]" />
              </div>
              <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Clinical Notes & Observations</h2>
            </div>

            <div className="relative bg-[#F7F9FF] border border-gray-150 rounded-xl p-3 min-h-[120px] flex flex-col justify-between">
              <textarea 
                value={noteText}
                onChange={(e) => setNoteText(e.target.value)}
                placeholder="Enter medical notes, observations, diagnosis summary, or comments..." 
                className="w-full bg-transparent outline-none resize-none text-[13.5px] text-gray-800 placeholder-gray-400 font-medium leading-relaxed"
                rows="6"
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

          {/* ALLERGIES CARD */}
          <div className="bg-white rounded-2xl border border-gray-200 shadow-sm p-5 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-lg bg-red-50 flex items-center justify-center shrink-0">
                  <AlertCircle size={15} className="text-red-500" />
                </div>
                <h2 className="text-[15px] font-extrabold text-gray-900 tracking-tight">Patient Allergies</h2>
              </div>
              {!isAllergyActive && (
                <button
                  type="button"
                  onClick={() => setIsAllergyActive(true)}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-gray-50 hover:bg-gray-100 text-[#061E8A] text-[12px] font-bold transition-colors"
                >
                  <Plus size={14} strokeWidth={2.5} />
                  Add Allergy
                </button>
              )}
            </div>

            {isAllergyActive && (
              <div className="relative bg-red-50/50 border border-red-100 rounded-xl p-3 min-h-[80px] flex flex-col justify-between">
                <textarea 
                  value={allergyText}
                  onChange={(e) => setAllergyText(e.target.value)}
                  placeholder="E.g., Penicillin, Peanuts, Latex..." 
                  className="w-full bg-transparent outline-none resize-none text-[13.5px] text-gray-800 placeholder-gray-400 font-medium leading-relaxed"
                  rows="2"
                ></textarea>
                <div className="flex justify-end mt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAllergyActive(false);
                      setAllergyText('');
                    }}
                    className="text-gray-400 hover:text-red-500 text-[12px] font-bold px-2 transition-colors"
                  >
                    Clear & Hide
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT COLUMN: Note Summary and Actions */}
        <div className="flex flex-col gap-3">
          <div className="bg-[#061E8A] text-white rounded-2xl p-5 shadow-sm flex flex-col gap-4">
            <div>
              <h3 className="font-extrabold text-[15px] tracking-tight">Notes Summary</h3>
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
            </div>

            <div className="flex flex-col gap-3">
              <button
                type="button"
                onClick={handleSaveClick}
                disabled={isSubmittingNote}
                className="w-full bg-[#53B4E4] hover:bg-[#459ec7] text-white py-2.5 rounded-xl font-bold text-[13px] transition-colors shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
              >
                {isSubmittingNote ? 'Saving...' : 'Save Notes'}
              </button>

              <button
                type="button"
                onClick={() => navigate(`/doctor/patients/${id}`, { state: breadcrumbState })}
                className="w-full bg-transparent border border-white/20 hover:bg-white/10 text-white py-2.5 rounded-xl font-bold text-[13px] transition-colors outline-none cursor-pointer"
              >
                Cancel
              </button>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};

export default MedicalNotes;
