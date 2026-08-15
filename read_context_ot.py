import sys
file_path = 'Backend/src/main/java/com/hms/Backend/nurse/service/NurseContextService.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()
    
# Find where OT_NURSE is handled
for i, line in enumerate(content.split('\n')):
    if "OT_NURSE" in line:
        print(f"Line {i+1}: {line}")
