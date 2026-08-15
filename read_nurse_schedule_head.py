import sys

file_path = 'Frontend/src/features/nurse/pages/NurseSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[:30]):
        if "HEAD_NURSE" in line:
            print(f"Line {i+1}: {line.strip()}")
