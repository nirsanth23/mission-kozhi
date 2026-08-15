import sys

# 1. Update routes.jsx
file_path = 'Frontend/src/features/nurse/routes.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# I need to add HeadNurseSchedule import if not present and the route
if "HeadNurseSchedule" not in content:
    content = content.replace(
        "import HeadNurseWardIncharge from \"./pages/HeadNurseWardIncharge\";",
        "import HeadNurseWardIncharge from \"./pages/HeadNurseWardIncharge\";\nimport HeadNurseSchedule from \"./pages/HeadNurseSchedule\";"
    )

if "<Route path=\"head-nurse/ward-incharge\"" in content:
    content = content.replace(
        "<Route path=\"head-nurse/ward-incharge\" element={<HeadNurseWardIncharge />} />",
        "<Route path=\"head-nurse/ward-incharge\" element={<HeadNurseWardIncharge />} />\n      <Route path=\"head-nurse/schedule\" element={<HeadNurseSchedule />} />"
    )
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Updated routes.jsx")

# 2. Update Sidebar.jsx
file_path2 = 'Frontend/src/features/nurse/component/Sidebar.jsx'
with open(file_path2, 'r', encoding='utf-8') as f:
    content2 = f.read()

if "Administration Schedule" not in content2:
    content2 = content2.replace(
        "{ icon: ClipboardCheck, label: \"Ward In-charge Assignment\", path: \"/nurse/head-nurse/ward-incharge\" },",
        "{ icon: ClipboardCheck, label: \"Ward In-charge Assignment\", path: \"/nurse/head-nurse/ward-incharge\" },\n    { icon: Users, label: \"Administration Schedule\", path: \"/nurse/head-nurse/schedule\" },"
    )
    with open(file_path2, 'w', encoding='utf-8') as f:
        f.write(content2)
    print("Updated Sidebar.jsx")

# 3. Update nurseAccess.js
file_path3 = 'Frontend/src/features/nurse/utils/nurseAccess.js'
with open(file_path3, 'r', encoding='utf-8') as f:
    content3 = f.read()

if "'/nurse/head-nurse/schedule'" not in content3:
    content3 = content3.replace(
        "return filterPaths(['/nurse', '/nurse/schedule', '/nurse/head-nurse/ward-incharge', '/nurse/beds', '/nurse/notifications', '/nurse/settings']);",
        "return filterPaths(['/nurse', '/nurse/schedule', '/nurse/head-nurse/schedule', '/nurse/head-nurse/ward-incharge', '/nurse/beds', '/nurse/notifications', '/nurse/settings']);"
    )
    content3 = content3.replace(
        "return ['/nurse/beds', '/nurse/schedule', '/nurse/physicians', '/nurse/head-nurse/ward-incharge'].some(p => path.startsWith(p));",
        "return ['/nurse/beds', '/nurse/schedule', '/nurse/physicians', '/nurse/head-nurse/ward-incharge', '/nurse/head-nurse/schedule'].some(p => path.startsWith(p));"
    )
    with open(file_path3, 'w', encoding='utf-8') as f:
        f.write(content3)
    print("Updated nurseAccess.js")

