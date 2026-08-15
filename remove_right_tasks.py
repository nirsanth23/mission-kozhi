import sys
import re
file_path = 'Frontend/src/features/nurse/pages/NurseDashboard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Replace the Upcoming Tasks column using regex
pattern = r'          \{\/\* Right: Upcoming Tasks \*\/}.*?(?=          \{\/\* .*? Bottom: Patient Census \(My Load\) .*? \*\/})'
new_content = re.sub(pattern, '', content, flags=re.DOTALL)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)

print("Removed Right: Upcoming Tasks block")
