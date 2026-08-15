import sys
file_path = 'Frontend/src/features/nurse/pages/NurseSchedule.jsx'
try:
    with open(file_path, 'r', encoding='utf-8') as f:
        lines = f.readlines()
        for i, line in enumerate(lines):
            if 'toLocaleDateString' in line:
                print(f"Line {i+1}: {line.strip()}")
except Exception as e:
    print("Error:", e)
