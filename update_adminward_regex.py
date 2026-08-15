import sys
import re

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 2. Update fetchInitialData
fetch_target = r'const \[wardsRes, deptsRes, patientsRes\] = await Promise\.all\(\[\s*axios\.get\(`\$\{API_BASE_URL\}/api/admin/wards`, \{ headers \}\)\.catch\(\(\) => \(\{ data: \[\] \}\)\),\s*axios\.get\(`\$\{API_BASE_URL\}/api/admin/settings/departments`, \{ headers \}\)\.catch\(\(\) => \(\{ data: \[\] \}\)\),\s*axios\.get\(`\$\{API_BASE_URL\}/api/nurse/patients`, \{ headers \}\)\.catch\(\(\) => \(\{ data: \[\] \}\)\)\s*\]\);'
fetch_replacement = """const [wardsRes, deptsRes, patientsRes, consultRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/admin/wards`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))
        ]);"""
content, c = re.subn(fetch_target, fetch_replacement, content)
print("fetch:", c)

fetch_set_target = r'setPatients\(patientsRes\.data \|\| \[\]\);'
fetch_set_replacement = 'setPatients(patientsRes.data || []);\n      setConsultationRooms((consultRes.data || []).map(r => ({ id: r.id, bedNumber: r.roomNumber, status: "Available", roomCategory: "Consultation", departmentId: r.departmentId, wardUnit: "Consultation" })));'
content, c = re.subn(fetch_set_target, fetch_set_replacement, content)
print("fetch_set:", c)

# 3. Update filteredBeds
filtered_beds_target = r'const filteredBeds = selectedArea \? beds\.filter\(b => \(b\.wardUnit === selectedArea\.name \|\| b\.wardId === selectedArea\.realId \|\| b\.departmentId === selectedArea\.realId\) && \(isRoomBased \? b\.roomCategory === activeServiceRoomTab : true\)\) : \[\];'
filtered_beds_replacement = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];'
content, c = re.subn(filtered_beds_target, filtered_beds_replacement, content)
print("filtered:", c)

# 4. Update currentAreaBeds
stats_target = r'const currentAreaBeds = beds\.filter\(b => displayAreas\.some\(w => w\.name === b\.wardUnit \|\| w\.realId === b\.wardId \|\| w\.realId === b\.departmentId\) && \(isRoomBased \? b\.roomCategory === activeServiceRoomTab : true\)\);'
stats_replacement = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true));'
content, c = re.subn(stats_target, stats_replacement, content)
print("stats:", c)

# 5. Update handleCreateBed
create_target = r'if \(selectedArea\.isDepartment\) \{\s*// Direct room in department\s*const \{ createDepartmentRoom \} = await import\(\'\.\./\.\./\.\./services/adminService\'\);\s*await createDepartmentRoom\(selectedArea\.realId, payload\);\s*\} else \{\s*// Room in ward\s*await axios\.post\(`\$\{API_BASE_URL\}/api/admin/wards/\$\{selectedArea\.realId\}/rooms`, payload, \{ headers \}\);\s*\}'
create_replacement = """if (activeServiceRoomTab === "CONSULTATION_ROOM") {
          await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId }, { headers });
        } else if (selectedArea.isDepartment) {
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }"""
content, c = re.subn(create_target, create_replacement, content)
print("create:", c)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated successfully")
