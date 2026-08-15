import sys
file_path = 'Backend/src/main/java/com/hms/Backend/nurse/controller/NursePersonalScheduleController.java'
try:
    with open(file_path, 'r', encoding='utf-8') as f:
        print(f.read())
except Exception as e:
    print("Error:", e)
