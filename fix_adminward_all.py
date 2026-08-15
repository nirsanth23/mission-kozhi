import sys

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. State changes
content = content.replace(
    'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });',
    'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient" });'
)
content = content.replace(
    'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });',
    'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient" });'
)
content = content.replace(
    'const [beds, setBeds] = useState([]);',
    'const [beds, setBeds] = useState([]);\n  const [consultationRooms, setConsultationRooms] = useState([]);'
)
content = content.replace(
    'const [activeServiceRoomTab, setActiveServiceRoomTab] = useState("OPERATION_THEATRE_ROOM"); // OPERATION_THEATRE_ROOM, DRESSING_ROOM, OPD_CONSULTATION_ROOM',
    'const [activeServiceRoomTab, setActiveServiceRoomTab] = useState("OPERATION_THEATRE_ROOM"); // OPERATION_THEATRE_ROOM, DRESSING_ROOM, OPD_ROOM, CONSULTATION_ROOM'
)

# 2. fetchInitialData changes
fetch_target = """        const [wardsRes, deptsRes, inpatientsRes] = await Promise.all([
          getAllWards(), 
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] }))
        ]);"""
fetch_replacement = """        const [wardsRes, deptsRes, inpatientsRes, consultRes] = await Promise.all([
          getAllWards(), 
          axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),
          axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))
        ]);"""
content = content.replace(fetch_target, fetch_replacement)
content = content.replace(
    'setPatients(inpatientsRes.data || []);',
    'setPatients(inpatientsRes.data || []);\n      setConsultationRooms((consultRes.data || []).map(r => ({ id: r.id, bedNumber: r.roomNumber, status: "Available", roomCategory: "Consultation", departmentId: r.departmentId, wardUnit: "Consultation" })));'
)

# 3. Helpers changes
dept_type_target = 'case "OPD_CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
dept_type_replacement = 'case "OPD_ROOM": return "Outpatient & Ambulatory Care";\n        case "CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
content = content.replace(dept_type_target, dept_type_replacement)

entity_names_target = 'case "OPD_CONSULTATION_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };'
entity_names_replacement = 'case "OPD_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };\n        case "CONSULTATION_ROOM": return { entity: "Consultation Dept", add: "Add Consultation Room", room: "Consultation Room" };'
content = content.replace(entity_names_target, entity_names_replacement)

# 4. Filtered beds and stats
filter_target = 'const filteredBeds = selectedArea ? beds.filter(b => b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) : [];'
filter_replacement = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) : [];'
content = content.replace(filter_target, filter_replacement)

stats_target = 'const currentAreaBeds = beds.filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId));'
stats_replacement = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId));'
content = content.replace(stats_target, stats_replacement)

# 5. createBed API Logic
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
content = content.replace(create_target, create_replacement)

# 6. UI Tabs
tab_target = """          <button
            onClick={() => setActiveServiceRoomTab("OPD_CONSULTATION_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "OPD_CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            OPD / Consultation Rooms
          </button>"""
tab_replacement = """          <button
            onClick={() => setActiveServiceRoomTab("OPD_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "OPD_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            OPD Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("CONSULTATION_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Consultation Rooms
          </button>"""
content = content.replace(tab_target, tab_replacement)

# 7. UI Type drop down (Remove it entirely)
form_target = """                <div>
                  <label className="block text-xs font-bold text-gray-400 uppercase mb-2">Type</label>
                  <select 
                    className="w-full bg-gray-50 border-none rounded-2xl px-5 py-4 focus:ring-2 focus:ring-blue-500 font-bold"
                    value={newBedForm.roomType}
                    onChange={e => setNewBedForm({...newBedForm, roomType: e.target.value})}
                  >
                    <option value="General">General</option>
                    <option value="Semi-Private">Semi-Private</option>
                    <option value="Private">Private</option>
                  </select>
                </div>"""
content = content.replace(form_target, "")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Restored and updated perfectly!")
