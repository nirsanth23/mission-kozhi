import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    # If we see tasks.map or tasks.length or setShowTaskModal, skip the line
    if "{tasks.map" in line:
        continue
    if "tasks.length" in line:
        continue
    if "setShowTaskModal" in line:
        continue
    if "No upcoming tasks scheduled" in line:
        continue
    if "Add Custom Task" in line and "<button" not in line and "</button>" not in line:
        # Don't skip if it's just a comment
        pass
    
    # Just to be safe from dangling tags, if I have orphaned `)}`, I should probably just clean the entire column manually.
    new_lines.append(line)

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(new_lines)
print("Removed offending tasks lines.")
