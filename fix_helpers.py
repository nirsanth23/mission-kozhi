import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. setConsultationRooms
set_target = 'setBeds(mergedBeds);'
set_replacement = 'setBeds(mergedBeds);\n      setConsultationRooms((consultRes.data || []).map(r => ({ id: `consult_${r.id}`, bedNumber: r.roomNumber, status: "Available", roomCategory: "CONSULTATION_ROOM", departmentId: r.departmentId, wardUnit: "Consultation" })));'
if 'setConsultationRooms' not in content[content.find('const fetchInitialData'):content.find('} catch (error) {')]:
    content = content.replace(set_target, set_replacement)
    print("Fixed setConsultationRooms")

# 2. getRequiredDepartmentType
dept_target = 'case "OPD_CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
dept_replace = 'case "OPD_ROOM": return "Outpatient & Ambulatory Care";\n      case "CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
if dept_target in content:
    content = content.replace(dept_target, dept_replace)
    print("Fixed getRequiredDepartmentType")

# 3. getEntityNames
ent_target = 'case "OPD_CONSULTATION_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };'
ent_replace = 'case "OPD_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };\n      case "CONSULTATION_ROOM": return { entity: "Consultation Dept", add: "Add Consultation Room", room: "Consultation Room" };'
if ent_target in content:
    content = content.replace(ent_target, ent_replace)
    print("Fixed getEntityNames")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Done fixing remaining bugs")
