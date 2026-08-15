import sys
file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[100:130]):
        print(line.rstrip())
