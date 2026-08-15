import sys

file_path = 'Frontend/src/features/nurse/component/Sidebar.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines):
        if "HEAD_NURSE" in line:
            print(f"Line {i+1}: {line.strip()}")
            print(f"Line {i+2}: {lines[i+1].strip()}")
            print(f"Line {i+3}: {lines[i+2].strip()}")
            print(f"Line {i+4}: {lines[i+3].strip()}")
            print(f"Line {i+5}: {lines[i+4].strip()}")
