import sys
file_path = 'Frontend/src/App.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines):
        if "path=" in line and "nurse" in line:
            print(line.strip())
