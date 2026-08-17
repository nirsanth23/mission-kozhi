import re

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix null status in tab counts
content = content.replace(
    "else if (tab === 'Completed') count = labItems.filter(item => item.status.toLowerCase() === 'completed').length;",
    "else if (tab === 'Completed') count = labItems.filter(item => item.status && item.status.toLowerCase() === 'completed').length;"
)

content = content.replace(
    "else if (tab === 'Pending') count = labItems.filter(item => item.status.toLowerCase() !== 'completed').length;",
    "else if (tab === 'Pending') count = labItems.filter(item => !item.status || item.status.toLowerCase() !== 'completed').length;"
)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
