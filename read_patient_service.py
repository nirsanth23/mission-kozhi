import sys
file_path = 'Backend/src/main/java/com/hms/Backend/nurse/service/NursePatientService.java'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()
    for i, line in enumerate(lines):
        if "getPatientsForNurse" in line:
            for j in range(max(0, i-2), min(len(lines), i+15)):
                print(f"Line {j+1}: {lines[j].strip()}")
            break
