import sys
import re
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Let's see if the marker "Bottom: Patient Census" is still there
if "Bottom: Patient Census" in content:
    print("Marker 'Bottom: Patient Census' found.")
else:
    print("Marker 'Bottom: Patient Census' NOT found.")

# Let's remove the rest of the Upcoming Tasks manually
# I'll just remove the whole div containing tasks.map
start_idx = content.find("              <div className=\"relative border-l-2 border-gray-300 ml-3 pl-6 space-y-6\">")
if start_idx != -1:
    end_idx = content.find("            </div>\n          </div>\n\n          {/* Bottom:", start_idx)
    if end_idx == -1:
        end_idx = content.find("            </div>\n          </div>\n\n          {/* ???", start_idx)
    if end_idx != -1:
        content = content[:start_idx] + content[end_idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Removed remaining task rendering block manually.")
