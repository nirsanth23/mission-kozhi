import sys
file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()
    if "getTodaySchedule" in content or "getNurseScheduleToday" in content:
        print("OTSchedule uses personal schedule logic")
    else:
        print("OTSchedule does NOT use personal schedule logic")
