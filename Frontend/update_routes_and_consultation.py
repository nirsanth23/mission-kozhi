import os
import re

filepath = 'Frontend/src/features/doctor/routes.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add MedicalNotes import
content = content.replace(
    "import AddNotes from './pages/AddNotes';",
    "import AddNotes from './pages/AddNotes';\nimport MedicalNotes from './pages/MedicalNotes';"
)

# Add Route for MedicalNotes
content = content.replace(
    "<Route path=\"patients/:id/add-notes\" element={<AddNotes />} />",
    "<Route path=\"patients/:id/add-notes\" element={<AddNotes />} />\n        <Route path=\"patients/:id/medical-notes\" element={<MedicalNotes />} />"
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)

filepath = 'Frontend/src/features/doctor/pages/Consultation.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add MedicalNotes action
content = content.replace(
    "{ label: 'Refer Specialist', icon: Users, path: `/doctor/patients/${id}/add-notes`, color: 'text-[#061E8A]' },",
    "{ label: 'Add Medical Notes', icon: FileText, path: `/doctor/patients/${id}/medical-notes`, color: 'text-[#8B5CF6]' },\n                    { label: 'Refer Specialist', icon: Users, path: `/doctor/patients/${id}/add-notes`, color: 'text-[#061E8A]' },"
)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
