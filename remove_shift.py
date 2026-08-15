import re

file_path = "Frontend/src/features/nurse/pages/NurseDailyNotes.jsx"
with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# Remove shift state
content = re.sub(r'const \[shift, setShift\] = useState\("Morning"\);\n\s*', '', content)

# Remove shift from mapped history
content = content.replace('shift: n.shift || "General",', '')

# Remove shift from payload
content = content.replace('shift: shift,', 'shift: "General",')

# Remove Duty Shift select field from UI
shift_ui_pattern = r'<div>\s*<label[^>]*>Duty Shift</label>\s*<select\s*value=\{shift\}\s*onChange=\{\(e\) => setShift\(e\.target\.value\)\}[^>]*>\s*<option>Morning</option>\s*<option>Afternoon</option>\s*<option>Night</option>\s*</select>\s*</div>'
content = re.sub(shift_ui_pattern, '', content)

# Change grid column definitions to remove one column
content = content.replace('grid-cols-[160px_160px_100px_100px_120px_1fr]', 'grid-cols-[160px_160px_100px_100px_1fr]')

# Remove Shift from Table Header
content = content.replace('<div>Author (Shift)</div>', '<div>Author</div>')

# Remove Shift from Table Row
shift_row_pattern = r'<div className="text-\[10px\] text-gray-400 uppercase mt-0\.5">\{item\.shift\}</div>'
content = re.sub(shift_row_pattern, '', content)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Removed Shift from NurseDailyNotes.jsx")
