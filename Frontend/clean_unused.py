import os
import re

filepath = 'Frontend/src/features/doctor/pages/Appointments.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = re.sub(r'\s*const \[activeMenu, setActiveMenu\] = useState\(null\);', '', content)
content = re.sub(r'\s*const handleCancel = async \(appointmentId\) => \{.*?setLoading\(false\);\s*\}\s*\};', '', content, flags=re.DOTALL)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
