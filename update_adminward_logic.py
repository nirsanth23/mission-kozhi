import sys
import re

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Add state for consultationRooms
state_target = 'const [beds, setBeds] = useState([]);'
state_replacement = 'const [beds, setBeds] = useState([]);\n  const [consultationRooms, setConsultationRooms] = useState([]);'
if 'const [consultationRooms, setConsultationRooms] = useState([]);' not in content:
    content = content.replace(state_target, state_replacement)

# 2. Update fetchInitialData
fetch_target = """        const [wardsRes, deptsRes, patientsRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/admin/wards`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] }))
        ]);"""
fetch_replacement = """        const [wardsRes, deptsRes, patientsRes, consultRes] = await Promise.all([
          axios.get(`${API_BASE_URL}/api/admin/wards`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))
        ]);"""
if 'consultRes' not in content:
    content = content.replace(fetch_target, fetch_replacement)
    
fetch_set_target = 'setPatients(patientsRes.data || []);'
fetch_set_replacement = 'setPatients(patientsRes.data || []);\n      setConsultationRooms((consultRes.data || []).map(r => ({ id: r.id, bedNumber: r.roomNumber, status: "Available", roomCategory: "Consultation", departmentId: r.departmentId, wardUnit: "Consultation" })));'
if 'setConsultationRooms' not in content:
    content = content.replace(fetch_set_target, fetch_set_replacement)

# 3. Update filteredBeds logic
filtered_beds_target = 'const filteredBeds = selectedArea ? beds.filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased ? b.roomCategory === activeServiceRoomTab : true)) : [];'
filtered_beds_replacement = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];'
if '(activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds)' not in content:
    content = content.replace(filtered_beds_target, filtered_beds_replacement)

# 4. Update currentAreaBeds logic for stats
stats_target = 'const currentAreaBeds = beds.filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased ? b.roomCategory === activeServiceRoomTab : true));'
stats_replacement = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true));'
if 'const currentAreaBeds = (activeServiceRoomTab' not in content:
    content = content.replace(stats_target, stats_replacement)

# 5. Update handleCreateBed
create_target = """        if (selectedArea.isDepartment) {
          // Direct room in department
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          // Room in ward
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }"""
create_replacement = """        if (activeServiceRoomTab === "CONSULTATION_ROOM") {
          await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId }, { headers });
        } else if (selectedArea.isDepartment) {
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }"""
if 'activeServiceRoomTab === "CONSULTATION_ROOM"' not in content[content.find('const handleCreateBed'):content.find('const handleDeleteWard')]:
    content = content.replace(create_target, create_replacement)


with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated successfully")
