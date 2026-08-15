import os
folder = 'Backend/src/main/java/com/hms/Backend/nurse/controller'
for file in os.listdir(folder):
    if file.endswith('.java'):
        with open(os.path.join(folder, file), 'r', encoding='utf-8') as f:
            if "/tasks" in f.read():
                print(f"Found /tasks in {file}")
