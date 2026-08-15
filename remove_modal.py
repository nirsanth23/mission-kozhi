import sys
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    if "{/* Add Custom Task Modal */}" in line:
        skip = True
    if skip and "</NurseLayout>" in line:
        skip = False
        new_lines.append(line)
        continue
        
    if not skip:
        new_lines.append(line)

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print("Removed Task Modal from NurseDashboard.jsx")
