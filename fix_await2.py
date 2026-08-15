import sys
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# using re to be safe about whitespaces
import re
content = re.sub(r'      await\s*\n      const statsResponse', '      const statsResponse', content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed await syntax error in NurseDashboard.jsx")
