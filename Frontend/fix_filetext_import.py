import os
import re

filepath = 'Frontend/src/features/doctor/pages/PatientDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Add FileText to lucide-react imports if it's not there
if 'FileText' not in content.split('lucide-react')[0]:
    content = content.replace("import { Users, Pill", "import { Users, Pill, FileText")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
