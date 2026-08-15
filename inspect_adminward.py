import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('const filteredBeds')
print(content[idx:idx+300])

idx = content.find('const currentAreaBeds')
print(content[idx:idx+300])

idx = content.find('const payload = {')
print(content[idx:idx+250])
