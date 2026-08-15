import sys
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace("      await\n      const statsResponse", "      const statsResponse")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed await syntax error in NurseDashboard.jsx")
