import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = 'departmentId: r.departmentId'
replacement = 'departmentId: (deptsRes.data || []).find(d => d.type === "Outpatient & Ambulatory Care")?.id'

if target in content:
    content = content.replace(target, replacement)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Fixed setConsultationRooms department mapping")
else:
    print("Target not found")
