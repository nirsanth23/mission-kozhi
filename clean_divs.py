import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    lines = f.readlines()

new_lines = []
skip = False
for i, line in enumerate(lines):
    # If it's one of the floating </div> tags before Patient Census, don't add it.
    if "</div>" in line and "</div>" == line.strip():
        # Let's just do a safer approach
        pass

# I'll use index based replacement
start_idx = -1
end_idx = -1

for i, line in enumerate(lines):
    if "? All patient status flags are stable. No urgent alerts." in line:
        start_idx = i + 2 # skip the </div> closing that block
    if "Bottom: Patient Census" in line:
        end_idx = i
        break

if start_idx != -1 and end_idx != -1:
    del lines[start_idx:end_idx]
    # Now I just need to insert the correct two closing divs for the Urgent Alerts column and the Grid.
    lines.insert(start_idx, "              </div>\n            </div>\n          </div>\n\n")

with open(file_path, 'w', encoding='utf-8') as f:
    f.writelines(lines)
print("Cleaned up floating divs.")
