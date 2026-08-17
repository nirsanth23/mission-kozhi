import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("  const result = item.result || {};\n", "")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
