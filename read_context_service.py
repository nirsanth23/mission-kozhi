import sys

file_path = 'Backend/src/main/java/com/hms/Backend/nurse/service/NurseContextService.java'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[65:85]):
        print(f"Line {65 + i + 1}: {line.strip()}")
