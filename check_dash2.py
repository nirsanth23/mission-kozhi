import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    print("".join(lines[500:515]))
