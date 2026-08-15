import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

start = content.find('const handleCreateWard =')
end = content.find('const handleCreateBed =', start)
print(content[start:end])
