import os
import re

filepath = 'Frontend/src/features/doctor/pages/Prescribe.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("bg-[#D84B4B] hover:bg-red-700", "bg-red-600 hover:bg-red-700")
content = content.replace("bg-[#F59E0B] hover:bg-yellow-600", "bg-red-600 hover:bg-red-700")
content = content.replace("icon: 'warning'", "icon: 'error'")

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
