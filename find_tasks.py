import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i, line in enumerate(lines):
    if "tasks" in line:
        # Encode with ascii and replace unknown characters to avoid powershell console printing errors
        print(f"Line {i+1}: {line.encode('ascii', 'replace').decode('ascii').rstrip()}")
