import sys
import re

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Remove the Tasks Summary block
# Starts with "{/* Tasks Summary */}" and ends before "</div>" of the grid
start_idx = content.find("{/* Tasks Summary */}")
if start_idx != -1:
    end_idx = content.find("        </div>\n\n        {/*", start_idx)
    # The div closing the grid is before the next section
    if end_idx != -1:
        content = content[:start_idx] + content[end_idx:]

# Adjust grid from 3 columns to 2 columns for the top summary cards
content = content.replace("<div className=\"grid grid-cols-1 md:grid-cols-3 gap-6 mt-2 mb-6\">", "<div className=\"grid grid-cols-1 md:grid-cols-2 gap-6 mt-2 mb-6\">")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)

print("Removed Tasks Summary and adjusted grid to 2 columns in NurseDashboard.jsx")
