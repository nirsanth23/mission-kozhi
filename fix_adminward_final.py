import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

def safe_replace(target, replacement, name):
    global content
    if target in content:
        content = content.replace(target, replacement)
        print(f"Replaced: {name}")
    else:
        print(f"FAILED: {name}")

# 1. State
safe_replace('const [beds, setBeds] = useState([]);', 'const [beds, setBeds] = useState([]);\n  const [consultationRooms, setConsultationRooms] = useState([]);', "beds state")
safe_replace('const [activeServiceRoomTab, setActiveServiceRoomTab] = useState("OPERATION_THEATRE_ROOM"); // OPERATION_THEATRE_ROOM, DRESSING_ROOM, OPD_CONSULTATION_ROOM', 'const [activeServiceRoomTab, setActiveServiceRoomTab] = useState("OPERATION_THEATRE_ROOM");', "tab state")
safe_replace('const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });', 'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient" });', "bed form state")
safe_replace('setNewBedForm({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });', 'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient" });', "bed form reset")

# 2. fetchInitialData
old_fetch = """      const [wardsRes, deptsRes, inpatientsRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/admin/wards`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] }))
      ]);"""
new_fetch = """      const [wardsRes, deptsRes, inpatientsRes, consultRes] = await Promise.all([
        axios.get(`${API_BASE_URL}/api/admin/wards`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/api/admin/settings/departments`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/api/nurse/patients`, { headers }).catch(() => ({ data: [] })),
        axios.get(`${API_BASE_URL}/api/admin/consultation-rooms`, { headers }).catch(() => ({ data: [] }))
      ]);"""
safe_replace(old_fetch, new_fetch, "fetchInitialData promise")

safe_replace('setPatients(inpatientsRes.data || []);', 'setPatients(inpatientsRes.data || []);\n      setConsultationRooms((consultRes.data || []).map(r => ({ id: `consult_${r.id}`, bedNumber: r.roomNumber, status: "Available", roomCategory: "CONSULTATION_ROOM", departmentId: r.departmentId, wardUnit: "Consultation" })));', "fetch setConsultationRooms")

# 3. Helpers
old_dept_type = """      switch (currentClinicalAreaType) {
        case "INPATIENT_WARD": return "Clinical Department";
        case "ICU_UNIT": return "Emergency & Critical Care";
        case "OPERATION_THEATRE_ROOM": return "Surgical & Theatre Services";
        case "DRESSING_ROOM": return "Dressing & Wound Care Services";
        case "OPD_CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";"""
new_dept_type = """      switch (currentClinicalAreaType) {
        case "INPATIENT_WARD": return "Clinical Department";
        case "ICU_UNIT": return "Emergency & Critical Care";
        case "OPERATION_THEATRE_ROOM": return "Surgical & Theatre Services";
        case "DRESSING_ROOM": return "Dressing & Wound Care Services";
        case "OPD_ROOM": return "Outpatient & Ambulatory Care";
        case "CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";"""
safe_replace(old_dept_type, new_dept_type, "getRequiredDepartmentType")

old_entities = """      switch (currentClinicalAreaType) {
        case "INPATIENT_WARD": return { entity: "Ward", add: "Create Ward", room: "Room" };
        case "ICU_UNIT": return { entity: "ICU Unit", add: "Create ICU Unit", room: "ICU Bed" };
        case "OPERATION_THEATRE_ROOM": return { entity: "OT Department", add: "Add Room", room: "OT Room" };
        case "DRESSING_ROOM": return { entity: "Dressing Dept", add: "Add Room", room: "Dressing Room" };
        case "OPD_CONSULTATION_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };"""
new_entities = """      switch (currentClinicalAreaType) {
        case "INPATIENT_WARD": return { entity: "Ward", add: "Create Ward", room: "Room" };
        case "ICU_UNIT": return { entity: "ICU Unit", add: "Create ICU Unit", room: "ICU Bed" };
        case "OPERATION_THEATRE_ROOM": return { entity: "OT Department", add: "Add Room", room: "OT Room" };
        case "DRESSING_ROOM": return { entity: "Dressing Dept", add: "Add Room", room: "Dressing Room" };
        case "OPD_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };
        case "CONSULTATION_ROOM": return { entity: "Consultation Dept", add: "Add Consultation Room", room: "Consultation Room" };"""
safe_replace(old_entities, new_entities, "getEntityNames")

# 4. Filters & Stats
old_filter = 'const filteredBeds = selectedArea ? beds.filter(b => b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) : [];'
new_filter = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];'
safe_replace(old_filter, new_filter, "filteredBeds")

old_stats = 'const currentAreaBeds = beds.filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId));'
new_stats = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true));'
safe_replace(old_stats, new_stats, "currentAreaBeds")

# 5. createBed
old_create = """      try {
        const payload = {
          ...newBedForm,
          bedNumber: roomNum,
          wardId: selectedArea.isDepartment ? null : selectedArea.realId,
          wardUnit: selectedArea.name,
          status: "Available",
          roomCategory: isRoomBased ? "Service" : "Inpatient",
        };
        
        if (selectedArea.isDepartment) {
          // Direct room in department
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          // Room in ward
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }"""
new_create = """      try {
        const payload = {
          ...newBedForm,
          bedNumber: roomNum,
          wardId: selectedArea.isDepartment ? null : selectedArea.realId,
          wardUnit: selectedArea.name,
          status: "Available",
          roomCategory: isRoomBased ? activeServiceRoomTab : "Inpatient",
        };
        
        if (activeServiceRoomTab === "CONSULTATION_ROOM") {
          await axios.post(`${API_BASE_URL}/api/admin/consultation-rooms`, { roomNumber: roomNum, departmentId: selectedArea.realId }, { headers });
        } else if (selectedArea.isDepartment) {
          const { createDepartmentRoom } = await import('../../../services/adminService');
          await createDepartmentRoom(selectedArea.realId, payload);
        } else {
          await axios.post(`${API_BASE_URL}/api/admin/wards/${selectedArea.realId}/rooms`, payload, { headers });
        }"""
safe_replace(old_create, new_create, "handleCreateBed")

# 6. UI Tabs
old_tabs = """          <button
            onClick={() => setActiveServiceRoomTab("OPD_CONSULTATION_ROOM")}
            className={`px-4 py-2 text-sm font-bold rounded-full transition-all ${
              activeServiceRoomTab === "OPD_CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            OPD / Consultation Rooms
          </button>"""
new_tabs = """          <button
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
safe_replace(old_tabs, new_tabs, "Tabs UI")

# 7. Type Dropdown
old_form = """                <div>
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
safe_replace(old_form, "", "Type Dropdown UI")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Finished!")
