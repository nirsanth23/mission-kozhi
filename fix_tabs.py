import sys
import re

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Replace the tab buttons using regex
target_tab_regex = r'<button\s*onClick=\{.*?setActiveServiceRoomTab\("OPD_CONSULTATION_ROOM"\).*?>\s*OPD / Consultation Rooms\s*</button>'

replacement_tab = """<button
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

content, count_tab = re.subn(target_tab_regex, replacement_tab, content, flags=re.DOTALL)
print(f"Replaced tabs {count_tab} times")

# 2. Fix the initial state comment
content = content.replace('OPD_CONSULTATION_ROOM', 'OPD_ROOM, CONSULTATION_ROOM')

# 3. getEntityNames
target_entity = r'case "OPD_ROOM": return \{ entity: "OPD Dept", add: "Add Room", room: "OPD Room" \};'
replacement_entity = 'case "OPD_ROOM": return { entity: "OPD Dept", add: "Add Room", room: "OPD Room" };\n        case "CONSULTATION_ROOM": return { entity: "Consultation Dept", add: "Add Consultation Room", room: "Consultation Room" };'
if "case \"CONSULTATION_ROOM\":" not in content:
    content, count_ent = re.subn(target_entity, replacement_entity, content)
    print(f"Replaced getEntityNames {count_ent} times")

# 4. getRequiredDepartmentType
target_dept_type = r'case "OPD_ROOM": return "Outpatient & Ambulatory Care";'
replacement_dept_type = 'case "OPD_ROOM": return "Outpatient & Ambulatory Care";\n        case "CONSULTATION_ROOM": return "Outpatient & Ambulatory Care";'
if "case \"CONSULTATION_ROOM\": return \"Outpatient & Ambulatory Care\";" not in content:
    content, count_dept = re.subn(target_dept_type, replacement_dept_type, content)
    print(f"Replaced getRequiredDepartmentType {count_dept} times")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Finished updates.")
