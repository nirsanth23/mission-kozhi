import sys
file_path = 'Backend/src/main/java/com/hms/Backend/nurse/controller/NursePatientController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()
    
# print lines around "/tasks"
lines = content.split('\n')
for i, line in enumerate(lines):
    if "/tasks" in line:
        for j in range(max(0, i-5), min(len(lines), i+20)):
            print(f"Line {j+1}: {lines[j]}")
        break
