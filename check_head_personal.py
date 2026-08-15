import sys

file_path = 'Frontend/src/features/nurse/pages/HeadNurseSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()
    if "My Schedule" in content or "Personal" in content:
        print("Found personal schedule mention in HeadNurseSchedule")
    else:
        print("No personal schedule mention")
