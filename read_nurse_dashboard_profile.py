import sys
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[:50]):
        if "useNurseProfile" in line:
            print(f"Line {i+1}: {line.strip()}")
