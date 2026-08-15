file_path = "C:/Users/gvibh/.gemini/antigravity-ide/brain/a7e6f0ea-4967-47bb-ba12-e7324145701d/task.md"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()
content = content.replace("- [ ] Redesign `NurseDashboard.jsx` layout to Grid System", "- [/] Redesign `NurseDashboard.jsx` layout to Grid System")
with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
