import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    # If we find "Timeline dot", we start skipping
    if "{/* Timeline dot */}" in line:
        skip = True
    
    if not skip:
        new_lines.append(line)
        
    # We stop skipping when we see "Bottom: Patient Census"
    if skip and "Bottom: Patient Census" in line:
        skip = False
        new_lines.append(line)

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print("Removed orphaned tasks UI from NurseDashboard.jsx")
