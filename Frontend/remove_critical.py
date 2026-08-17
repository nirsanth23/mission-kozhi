import os
import re

filepath = 'Frontend/src/features/doctor/pages/PatientDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

pattern = r'\s*<span className=\{`mt-2\.5 px-3 py-1 rounded-full text-\[10\.5px\] font-black uppercase tracking-wider border text-center\s*\$\{patient\.isInpatient\s*\?\s*\'bg-red-50 text-red-600 border-red-100\'\s*:\s*\'bg-blue-50 text-blue-600 border-blue-100\'\}`\}>\s*\{patient\.isInpatient \? \'! Critical Care\' : \'Standard Care\'\}\s*</span>'

content = re.sub(pattern, '', content, flags=re.DOTALL)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
