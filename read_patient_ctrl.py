import sys
file_path = 'Backend/src/main/java/com/hms/Backend/nurse/controller/NursePatientController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines[:50]):
        print(f"Line {i+1}: {line.strip()}")
