import os

filepath = 'Frontend/src/features/doctor/pages/MedicalNotes.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("icon: 'warning', confirmColor: 'bg-[#F59E0B] hover:bg-yellow-600'", "icon: 'error', confirmColor: 'bg-red-600 hover:bg-red-700'")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
