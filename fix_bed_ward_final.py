import sys

file_path = 'Frontend/src/features/nurse/pages/NurseBedWard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

for i in range(len(lines)-1, -1, -1):
    if "</NurseLayout>" in lines[i]:
        # remove the line right before it if it is </div>
        if "</div>" in lines[i-1]:
            del lines[i-1]
            break

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(lines)
print("Removed extra </div>")
