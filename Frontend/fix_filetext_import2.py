import os
import re

filepath = 'Frontend/src/features/doctor/pages/PatientDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("from 'lucide-react'", ", FileText } from 'lucide-react'")
content = content.replace("} , FileText }", ", FileText }")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
