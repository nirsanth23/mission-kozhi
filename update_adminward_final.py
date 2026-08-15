import sys

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. State
if 'const [consultationRooms, setConsultationRooms] = useState([]);' not in content:
    content = content.replace('const [beds, setBeds] = useState([]);', 'const [beds, setBeds] = useState([]);\n  const [consultationRooms, setConsultationRooms] = useState([]);')

# 2. fetchInitialData
if 'consultRes' not in content:
    content = content.replace('const [wardsRes, deptsRes, inpatientsRes] = await Promise.all([', 'const [wardsRes, deptsRes, inpatientsRes, consultRes] = await Promise.all([')
    content = content.replace('axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] }))', 'axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),\n          axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))')
    
if 'setConsultationRooms' not in content:
    content = content.replace('setPatients(inpatientsRes.data || []);', 'setPatients(inpatientsRes.data || []);\n      setConsultationRooms((consultRes.data || []).map(r => ({ id: r.id, bedNumber: r.roomNumber, status: "Available", roomCategory: "Consultation", departmentId: r.departmentId, wardUnit: "Consultation" })));')

# 3. filteredBeds
if 'consultationRooms : beds)' not in content:
    content = content.replace(
        'const filteredBeds = selectedArea ? beds.filter(b =>',
        'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b =>'
    )
    content = content.replace(
        'isRoomBased ? b.roomCategory === activeServiceRoomTab : true',
        'isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true'
    )

# 4. currentAreaBeds
if 'const currentAreaBeds = (activeServiceRoomTab' not in content:
    content = content.replace(
        'const currentAreaBeds = beds.filter(b => displayAreas.some',
        'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some'
    )

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated successfully")
