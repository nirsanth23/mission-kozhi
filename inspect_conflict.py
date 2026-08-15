import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('<<<<<<<')
if idx != -1:
    end_idx = content.find('>>>>>>>', idx) + 30
    print(content[max(0, idx - 200) : end_idx])
else:
    print("No conflict found")
