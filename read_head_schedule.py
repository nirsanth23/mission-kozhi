import sys

file_path = 'Frontend/src/features/nurse/pages/HeadNurseSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[120:150]):
        print(line.rstrip())
