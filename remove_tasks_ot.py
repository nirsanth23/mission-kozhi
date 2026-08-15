import sys

file_path = 'Frontend/src/features/nurse/pages/OTSchedule.jsx'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# 1. Remove Right Column (Daily Tasks)
start_str = "          {/* Right: Daily Tasks & Alerts */}"
end_str = "          {/* "?"?"? Bottom: OT Rooms / Beds Grid "?"?"? */}"

if start_str in content and end_str in content:
    start_idx = content.find(start_str)
    end_idx = content.find(end_str)
    content = content[:start_idx] + content[end_idx:]

# 2. Make Left Column take full width
content = content.replace("<div className=\"lg:col-span-8 space-y-4\">", "<div className=\"lg:col-span-12 space-y-4\">")

# 3. Clean up the task state variables and logic
content = content.replace("""  // Daily Tasks
  const [dailyTasks, setDailyTasks] = useState([
    { id: 1, label: "Perform morning vitals round - ICU North", sub: "Scheduled: 08:00 AM", completed: false },
    { id: 2, label: "Post-op assessment: Bed 402", sub: "Priority: High", completed: false },
    { id: 3, label: "Administer prescribed IV meds", sub: "Due: 10:30 AM", completed: false },
    { id: 4, label: "Review new admission files", sub: "Ward C", completed: false }
  ]);
  const [showTaskModal, setShowTaskModal] = useState(false);
  const [newTask, setNewTask] = useState({ label: "", sub: "" });""", "")

content = content.replace("""  const completedCount = dailyTasks.filter(t => t.completed).length;

  const toggleTask = (id) => {
    setDailyTasks(prev => prev.map(t => t.id === id ? { ...t, completed: !t.completed } : t));
  };

  const handleAddCustomTask = (e) => {
    e.preventDefault();
    if (!newTask.label) { toast.error("Task title is required."); return; }
    setDailyTasks(prev => [...prev, {
      id: Date.now(),
      label: newTask.label,
      sub: newTask.sub || "General Task",
      completed: false
    }]);
    setShowTaskModal(false);
    setNewTask({ label: "", sub: "" });
  };""", "")

# Remove the Task Modal JSX
modal_start = content.find("{/* Add Custom Task Modal */}")
if modal_start != -1:
    modal_end = content.find("      </div>\n    </NurseLayout>", modal_start)
    if modal_end != -1:
        content = content[:modal_start] + content[modal_end:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed Upcoming Tasks from OTSchedule.jsx")

