import sys
file_path = 'Frontend/src/features/nurse/pages/NurseSchedule.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()
    if "ICU_NURSE" in content or "OT_NURSE" in content:
        print("Found ICU/OT in NurseSchedule")
    else:
        print("Not found ICU/OT in NurseSchedule")
