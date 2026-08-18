import os
import re

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Remove the Key Result Value block
pattern = r'\s*<div className="w-full xl:w-\[350px\] shrink-0 flex flex-col gap-6">\s*<div className="bg-white rounded-\[1\.25rem\] border border-gray-200 p-5 shadow-sm">.*?Value Type: \{item\.resultValue \|\| \'Numeric\'\}\s*</div>\s*</div>\s*</div>'

content = re.sub(pattern, '', content, flags=re.DOTALL)

# Remove the unused ActivityIcon component
icon_pattern = r'\s*const ActivityIcon = \(\) => \(\s*<svg.*?</svg>\s*\);'
content = re.sub(icon_pattern, '', content, flags=re.DOTALL)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
