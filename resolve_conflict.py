import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import re

# Find the conflict block
conflict_pattern = re.compile(r'<<<<<<< HEAD\n(.*?)\n=======\n(?:.*?)\n>>>>>>> origin/Test\n', re.DOTALL)
content = conflict_pattern.sub(r'\1\n', content)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Resolved conflict by keeping HEAD")
