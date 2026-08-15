import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove the Right Column (Upcoming Tasks)
start_str = "          {/* Right: Upcoming Tasks */}"
end_str = "          {/* --- Bottom: Patient Census (My Load) --- */}"

if start_str in content and end_str in content:
    start_idx = content.find(start_str)
    end_idx = content.find(end_str)
    content = content[:start_idx] + content[end_idx:]

# 2. Make Left Column take full width
content = content.replace("<div className=\"lg:col-span-8 space-y-4\">", "<div className=\"lg:col-span-12 space-y-4\">")

# 3. Clean up the task state variables and fetch logic
# We don't necessarily have to remove them right now, but it's cleaner.
content = content.replace("const [tasks, setTasks] = useState([]);", "")
content = content.replace("const [activeTaskMenu, setActiveTaskMenu] = useState(null);", "")
content = content.replace("const [showTaskModal, setShowTaskModal] = useState(false);", "")
content = content.replace("const [newTask, setNewTask] = useState({ time: \"\", title: \"\", subtitle: \"\" });", "")

# Remove fetchTasks block completely
fetch_start = content.find("const fetchTasks = async () => {")
if fetch_start != -1:
    fetch_end = content.find("  const fetchData = async () => {", fetch_start)
    if fetch_end != -1:
        content = content[:fetch_start] + content[fetch_end:]

# Remove fetchTasks() from useEffect
content = content.replace("fetchTasks();\n", "")
content = content.replace("fetchTasks();", "")

# Remove the Task Modal JSX
modal_start = content.find("{/* Add Custom Task Modal */}")
if modal_start != -1:
    modal_end = content.find("      </div>\n    </NurseLayout>", modal_start)
    if modal_end != -1:
        content = content[:modal_start] + content[modal_end:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed Upcoming Tasks from NurseDashboard.jsx")

