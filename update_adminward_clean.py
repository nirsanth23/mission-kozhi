import sys

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove Room Type drop down
# First, remove it from the state
content = content.replace(
    'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });',
    'const [newBedForm, setNewBedForm] = useState({ bedNumber: "", roomCategory: "Inpatient" });'
)
content = content.replace(
    'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient", roomType: "General" });',
    'setNewBedForm({ bedNumber: "", roomCategory: "Inpatient" });'
)

# Second, remove the JSX for Type drop down
form_input_target = """                <div>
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
if form_input_target in content:
    content = content.replace(form_input_target, '')
else:
    print("Warning: Form input target not found!")

# 2. Separate OPD and Consultation Tabs
# a. getRequiredDepartmentType
target_get_dept_type = 'case "OPD_CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
replacement_get_dept_type = 'case "OPD_ROOM": return "Outpatient & Ambulatory Care";\n        case "CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
content = content.replace(target_get_dept_type, replacement_get_dept_type)

# b. getEntityNames
target_entity_names = 'case "OPD_CONSULTATION_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };'
replacement_entity_names = 'case "OPD_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };\n        case "CONSULTATION_ROOM": return { entity: "Consultation Dept", add: "Add Room", room: "Consultation Room" };'
content = content.replace(target_entity_names, replacement_entity_names)

# c. The Tabs themselves
target_tab = """          <button
            onClick={() => setActiveServiceRoomTab("OPD_CONSULTATION_ROOM")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
              activeServiceRoomTab === "OPD_CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            OPD / Consultation Rooms
          </button>"""

replacement_tab = """          <button
            onClick={() => setActiveServiceRoomTab("OPD_ROOM")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
              activeServiceRoomTab === "OPD_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            OPD Rooms
          </button>
          <button
            onClick={() => setActiveServiceRoomTab("CONSULTATION_ROOM")}
            className={`flex-1 py-3 px-4 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-300 ${
              activeServiceRoomTab === "CONSULTATION_ROOM" ? "bg-purple-600 text-white shadow" : "bg-white text-gray-600 border border-gray-200"
            }`}
          >
            Consultation Rooms
          </button>"""
content = content.replace(target_tab, replacement_tab)


with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated successfully")
