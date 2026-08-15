import sys

file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove Right Column (Daily Tasks)
# I will use re to remove it safely
import re

start_marker = "          {/* Right: Daily Tasks & Alerts */}"
end_marker = "          {/* --- Bottom: OT Rooms / Beds Grid --- */}"
# The file has these characters encoded somehow in powershell output previously. Let's just find "Bottom:"
end_marker_idx = content.find("Bottom: OT Rooms")

if start_marker in content and end_marker_idx != -1:
    start_idx = content.find(start_marker)
    # go back to the exact beginning of the line for end_marker
    actual_end_idx = content.rfind("          {/*", start_idx, end_marker_idx)
    if actual_end_idx == -1:
        actual_end_idx = content.rfind("{/*", start_idx, end_marker_idx)
    
    # Just to be safe, I'll extract it using a regex or simple split
    pass

# Simpler logic
content = re.sub(r'          \{\/\* Right: Daily Tasks & Alerts \*\/}.*?(?=          \{\/\* .*? Bottom: OT Rooms \/ Beds Grid .*? \*\/})', '', content, flags=re.DOTALL)

# 2. Make Left Column take full width
content = content.replace("<div className=\"lg:col-span-8 space-y-4\">", "<div className=\"lg:col-span-12 space-y-4\">")

# Remove Task Modal
content = re.sub(r'      \{\/\* Add Custom Task Modal \*\/}.*?(?=    <\/NurseLayout>)', '', content, flags=re.DOTALL)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed Upcoming Tasks from OTSchedule.jsx")

