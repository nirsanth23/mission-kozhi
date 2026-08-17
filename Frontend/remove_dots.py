import os
import re

filepath = 'Frontend/src/features/doctor/pages/Appointments.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove the entire <div className="relative"> ... </div> block with the MoreVertical button
pattern_menu = r'\s*<div className="relative">\s*<button\s*onClick=\{.*?setActiveMenu.*?>\s*<MoreVertical size=\{18\} />\s*</button>.*?</div>\s*</div>\s*(?=\s*</div>)'

content = re.sub(pattern_menu, '', content, flags=re.DOTALL)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
