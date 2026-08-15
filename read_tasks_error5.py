import sys
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[390:410]):
        print(f"Line {390+i+1}: {line.encode('ascii', 'replace').decode('ascii').rstrip()}")
