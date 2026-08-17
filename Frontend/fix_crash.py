import re

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'r', encoding='utf-8') as f:
    content = f.read()

# Fix renderStatusBadge
content = content.replace(
    'const renderStatusBadge = (status) => {\n    const s = status.toLowerCase();',
    'const renderStatusBadge = (status) => {\n    const s = status ? status.toLowerCase() : "pending";'
)

# Fix filter logic
old_filter = """  const filteredReports = labItems.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Emergency') return item.emergency === true;
    return item.status === activeTab;
  });"""

new_filter = """  const filteredReports = labItems.filter(item => {
    if (activeTab === 'All') return true;
    if (activeTab === 'Emergency') return item.emergency === true;
    if (!item.status) return false;
    return item.status.toLowerCase() === activeTab.toLowerCase();
  });"""

content = content.replace(old_filter, new_filter)

with open('Frontend/src/features/doctor/pages/MedicalReports.jsx', 'w', encoding='utf-8') as f:
    f.write(content)
