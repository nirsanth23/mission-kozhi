import os

filepath = 'Frontend/src/features/doctor/pages/ReportDetails.jsx'
with open(filepath, 'r', encoding='utf-8') as f:
    content = f.read()

# Instead of exact block matching which fails on formatting, we'll use regex to remove the button container entirely.
import re

content = re.sub(r'<div className="flex items-center gap-2\.5 shrink-0 self-stretch md:self-auto justify-end">.*?</div>', '', content, flags=re.DOTALL)

with open(filepath, 'w', encoding='utf-8') as f:
    f.write(content)
