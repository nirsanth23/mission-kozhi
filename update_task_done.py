file_path = "C:/Users/gvibh/.gemini/antigravity-ide/brain/a7e6f0ea-4967-47bb-ba12-e7324145701d/task.md"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

content = content.replace("- [/] Redesign `NurseDashboard.jsx` layout to Grid System", "- [x] Redesign `NurseDashboard.jsx` layout to Grid System")
content = content.replace("- [ ] Implement Receptionist Calendar Widget on the right column", "- [x] Implement Receptionist Calendar Widget on the right column")
content = content.replace("- [ ] Remove redundant/restricted Quick Actions (New Admission, View Beds, Patient Care)", "- [x] Remove redundant/restricted Quick Actions (New Admission, View Beds, Patient Care)")
content = content.replace("- [ ] Format \"Patient Census (My Load)\" block into a horizontal card list", "- [x] Format \"Patient Census (My Load)\" block into a horizontal card list")
content = content.replace("- [ ] Add aesthetic enhancements (Welcome Header, proper coloring, modern fonts)", "- [x] Add aesthetic enhancements (Welcome Header, proper coloring, modern fonts)")
content = content.replace("- [ ] Verify functionality (Calendar month traversal, correct My Load patients render)", "- [/] Verify functionality (Calendar month traversal, correct My Load patients render)")

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)
