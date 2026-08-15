import sys

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Fix handleCreateBed logic
idx = content.find('if (selectedArea.isDepartment)')
if idx != -1:
    old_create = content[idx:content.find('}', content.find('await axios.post(')) + 1]
    new_create = """if (activeServiceRoomTab === "CONSULTATION_ROOM") {
          await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId }, { headers });
        } else if (selectedArea.isDepartment) {
          // Direct room in department
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          // Room in ward
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }"""
    if "API_BASE_URL}/api/admin/consultation-rooms" not in content:
        content = content.replace(old_create, new_create)
        print("Fixed handleCreateBed")

# 2. Fix the roomCategory payload in handleCreateBed so that OPD/OT rooms save as their specific activeServiceRoomTab
payload_idx = content.find('roomCategory: isRoomBased ? "Service" : "Inpatient",')
if payload_idx != -1:
    content = content.replace('roomCategory: isRoomBased ? "Service" : "Inpatient",', 'roomCategory: isRoomBased ? activeServiceRoomTab : "Inpatient",')
    print("Fixed roomCategory in payload")

# 3. Fix filteredBeds
filter_idx = content.find('const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) : [];')
if filter_idx != -1:
    new_filter = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];'
    content = content.replace(content[filter_idx:filter_idx+245], new_filter)
    print("Fixed filteredBeds")

# 4. Fix currentAreaBeds
stats_idx = content.find('const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId));')
if stats_idx != -1:
    new_stats = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true));'
    content = content.replace(content[stats_idx:stats_idx+217], new_stats)
    print("Fixed currentAreaBeds")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated successfully")
