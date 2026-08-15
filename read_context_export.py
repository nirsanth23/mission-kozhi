import sys

file_path = 'Frontend/src/features/nurse/context/NurseProfileContext.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    print("".join(lines[55:75]))
