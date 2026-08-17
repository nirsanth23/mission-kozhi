import os
import re

add_notes_path = 'Frontend/src/features/doctor/pages/AddNotes.jsx'
medical_notes_path = 'Frontend/src/features/doctor/pages/MedicalNotes.jsx'

with open(add_notes_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace component name
content = content.replace("const AddNotes = () => {", "const MedicalNotes = () => {")
content = content.replace("export default AddNotes;", "export default MedicalNotes;")
content = content.replace("Refer Specialist", "Medical Notes")
content = content.replace("Refer a Specialist", "Add Medical Notes")
content = content.replace("Referral Summary", "Notes Summary")

# Remove selectedSpecialist states and dropdown
content = re.sub(r'const \[specialistName, setSpecialistName\].*?;\n', '', content)
content = re.sub(r'const \[selectedSpecialist, setSelectedSpecialist\].*?;\n', '', content)
content = re.sub(r'const \[isSpecialistSelected, setIsSpecialistSelected\].*?;\n', '', content)
content = re.sub(r'const \[showDropdown, setShowDropdown\].*?;\n', '', content)
content = re.sub(r'const \[doctors, setDoctors\].*?;\n', '', content)
content = re.sub(r'const \[isSubmittingReferral, setIsSubmittingReferral\].*?;\n', '', content)

# Remove getReferableDoctors effect
content = re.sub(r'useEffect\(\(\) => \{\n\s*const loadDoctors = async \(\) => \{.*?\}, \[\]\);\n', '', content, flags=re.DOTALL)

# Modify handleSaveClick to just be handleSaveClick for notes, remove handleReferClick
content = re.sub(r'const handleReferClick = async \(\) => \{.*?};\n', '', content, flags=re.DOTALL)

# Remove the whole Referral Card HTML block
content = re.sub(r'\{\/\*\s*"?"? REFER A SPECIALIST CARD "?"?\s*\*\/}.*?\{\/\*\s*"?"? CLINICAL NOTES CARD "?"?\s*\*\/\}', '{/* "?"? CLINICAL NOTES CARD "?"? */}', content, flags=re.DOTALL)

# Fix summary rendering
content = re.sub(r'<div className="flex flex-col gap-1 border-t border-white/5 pt-3">\s*<span className="text-white/60">Selected Specialist:</span>\s*<span className="truncate">.*?</span>\s*</div>', '', content, flags=re.DOTALL)

# Change Send Referral button to Save Notes button
old_btn = """<button
                  type="button"
                  onClick={handleReferClick}
                  disabled={isSubmittingReferral || !isSpecialistSelected}
                  className="w-full bg-[#53B4E4] hover:bg-[#459ec7] text-white py-2.5 rounded-xl font-bold text-[13px] transition-colors shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
                >
                  {isSubmittingReferral ? 'Referring...' : 'Send Referral'}
                </button>"""
new_btn = """<button
                  type="button"
                  onClick={handleSaveClick}
                  disabled={isSubmittingNote}
                  className="w-full bg-[#53B4E4] hover:bg-[#459ec7] text-white py-2.5 rounded-xl font-bold text-[13px] transition-colors shadow-xs shrink-0 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed border-0"
                >
                  {isSubmittingNote ? 'Saving...' : 'Save Notes'}
                </button>"""
content = content.replace(old_btn, new_btn)

# Ensure one single column in the grid since we removed referral
content = content.replace("grid-cols-[1fr_300px]", "grid-cols-[1fr_300px]")

with open(medical_notes_path, 'w', encoding='utf-8') as f:
    f.write(content)
