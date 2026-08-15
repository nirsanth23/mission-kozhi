import sys
file_path = 'Frontend/src/features/nurse/routes.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for line in lines:
        if "HeadNurseSchedule" in line:
            print(line.strip())
