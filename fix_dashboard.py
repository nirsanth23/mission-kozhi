import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = "const { nurseContext, hasReliableContext, assignmentType } = useNurseProfile();"
replacement = "const { nurseContext, hasReliableContext, assignmentType, assignedWardCode } = useNurseProfile();"

if target in content:
    content = content.replace(target, replacement)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Fixed assignedWardCode in NurseDashboard.jsx")
else:
    print("Target string not found")

