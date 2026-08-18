import os
import re

filepath = 'Frontend/src/features/doctor/pages/MedicalNotes.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace API imports
content = content.replace(
    "import { addVisitNote } from '../api/patientVisitsApi';",
    "import { updatePatientAllergies } from '../api/patientsApi';\nimport { addClinicalNote } from '../api/clinicalNotesApi';"
)

content = content.replace("import { Image as ImageIcon, Paperclip, X, FileText } from 'lucide-react';", "import { Image as ImageIcon, Paperclip, X, FileText, Plus, AlertCircle } from 'lucide-react';")

# Add state variables
state_vars = """
  const [allergyText, setAllergyText] = useState('');
  const [isAllergyActive, setIsAllergyActive] = useState(false);
"""
content = content.replace("const [isSubmittingNote, setIsSubmittingNote] = useState(false);", "const [isSubmittingNote, setIsSubmittingNote] = useState(false);\n" + state_vars)

# Load allergies when patient loads
load_patient = """
      try {
        setLoading(true);
        const data = await getDoctorPatient(id);
        setPatient(data);
        if (data.allergies) {
          setAllergyText(data.allergies);
          setIsAllergyActive(true);
        }
"""
content = content.replace("try {\n        setLoading(true);\n        const data = await getDoctorPatient(id);\n        setPatient(data);", load_patient)

# Update handleSaveClick
old_save = """  const handleSaveClick = async () => {
    if (!noteText.trim() && attachments.length === 0) {
      Swal.fire({ title: 'Validation Error', text: 'Please enter a text note or attach a document.', icon: 'warning', confirmColor: 'bg-[#F59E0B] hover:bg-yellow-600', confirmButtonText: 'Try Again' });
      return;
    }

    if (!visitId) {
      Swal.fire({ title: 'Missing Visit', text: 'No active visit found to attach notes.', icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700', confirmButtonText: 'Try Again' });
      return;
    }

    try {
      setIsSubmittingNote(true);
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

      await addVisitNote(visitId, {
        notes: noteText?.trim() || null,
        attachments: base64Attachments
      });
      
      Swal.fire({ title: 'Success', text: 'Medical notes saved successfully!', icon: 'success', confirmColor: 'bg-[#059669] hover:bg-[#047857]' }).then(() => {
        navigate(`/doctor/patients/${id}`, { state: breadcrumbState });
      });
      
    } catch (err) {
      const msg = err?.response?.data?.message || 'Failed to save note. Please try again.';
      Swal.fire({ title: 'Save Failed', text: msg, icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700', confirmButtonText: 'Try Again' });
    } finally {
      setIsSubmittingNote(false);
    }
  };"""

new_save = """  const handleSaveClick = async () => {
    if (!noteText.trim() && attachments.length === 0 && !allergyText.trim()) {
      Swal.fire({ title: 'Validation Error', text: 'Please enter a text note, attach a document, or add an allergy before saving.', icon: 'warning', confirmColor: 'bg-[#F59E0B] hover:bg-yellow-600', confirmButtonText: 'Try Again' });
      return;
    }

    try {
      setIsSubmittingNote(true);
      
      // Update allergies if modified
      if (isAllergyActive) {
        await updatePatientAllergies(patient.patientCode, allergyText.trim());
      }

      // Save Clinical Note only if there's note content or attachments
      if (noteText.trim() || attachments.length > 0) {
        if (!visitId) {
          Swal.fire({ title: 'Missing Visit', text: 'No active visit found to attach notes.', icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700', confirmButtonText: 'Try Again' });
          setIsSubmittingNote(false);
          return;
        }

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

        await addClinicalNote(visitId, {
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
  };"""
content = content.replace(old_save, new_save)

# Add allergy UI after clinical notes card
allergy_ui = """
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
"""
content = content.replace("</div>\n        </div>\n\n        {/* RIGHT COLUMN: Note Summary and Actions */}", "</div>\n" + allergy_ui + "        </div>\n\n        {/* RIGHT COLUMN: Note Summary and Actions */}")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
