import sys

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[-20:]):
        print(f"Line {len(lines) - 20 + i + 1}: {line.strip()}")
