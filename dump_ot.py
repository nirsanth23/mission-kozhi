import sys
file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import json
# just write the content to a temp markdown file
with open('temp_ot_schedule.md', 'w', encoding='utf-8') as f:
    f.write(content)
