import sys

file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# I will find the top part
top_part = content[:content.find("          {/* ??? Bottom: Patient Census (My Load) ??? */}")]
if top_part == content:
    top_part = content[:content.find("          {/*")] # just find the next comment if encoding failed

# I will find the bottom part
bottom_part = content[content.find("        <div className=\"space-y-4\">\n          <h2 className=\"text-lg font-black text-gray-900\">Patient Census (My Load)</h2>"):]

# Now I need to properly close the tags for the top part.
# The top part starts with:
# <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
#   <div className="lg:col-span-12 space-y-4">
#     <h2 className="text-lg font-black text-gray-900">Urgent Patient Alerts</h2>
#     <div className="space-y-4">
#       ... alerts ...
#     </div>
#

# Let's cleanly construct the middle part
# 1. find the end of the urgent alerts
end_of_alerts = top_part.find("              {alerts.length === 0 && (")
if end_of_alerts != -1:
    end_of_alerts = top_part.find("              )}", end_of_alerts) + 16

# Extract exactly the top part up to the end of alerts block
clean_top = top_part[:end_of_alerts]

# Add the closing tags for the Urgent Alerts section and the grid
clean_top += "\n            </div>\n          </div>\n        </div>\n\n        {/* --- Bottom: Patient Census (My Load) --- */}\n"

# Rewrite the file
with open(file_path, 'w', encoding='utf-8') as f:
    f.write(clean_top + bottom_part)
print("File completely sanitized.")

