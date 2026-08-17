import os

filepath = 'Frontend/src/features/doctor/pages/PatientDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

old_actions = """                    { label: 'Refer Specialist', icon: Users, path: `/doctor/patients/${id}/add-notes`, color: 'text-[#061E8A]' },
                    { label: 'Prescribe Medication', icon: Pill, path: `/doctor/patients/${id}/prescribe`, color: 'text-[#059669]' },"""

new_actions = """                    { label: 'Add Medical Notes', icon: FileText, path: `/doctor/patients/${id}/add-notes`, color: 'text-[#8B5CF6]' },
                    { label: 'Refer Specialist', icon: Users, path: `/doctor/patients/${id}/refer`, color: 'text-[#061E8A]' },
                    { label: 'Prescribe Medication', icon: Pill, path: `/doctor/patients/${id}/prescribe`, color: 'text-[#059669]' },"""

content = content.replace(old_actions, new_actions)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
