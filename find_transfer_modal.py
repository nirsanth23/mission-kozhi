import sys

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines):
        if "{/* --- Bed Transfer Modal --- */}" in line:
            print("".join(lines[i-5:i+5]))
