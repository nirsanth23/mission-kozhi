import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const handleCreateBed')
end_idx = content.find('} catch (error)', start_idx)
print("=== handleCreateBed ===")
print(content[start_idx:end_idx])

start_idx_2 = content.find('const filteredBeds')
end_idx_2 = content.find('\n', start_idx_2)
print("=== filteredBeds ===")
print(content[start_idx_2:end_idx_2])

start_idx_3 = content.find('const currentAreaBeds')
end_idx_3 = content.find('\n', start_idx_3)
print("=== currentAreaBeds ===")
print(content[start_idx_3:end_idx_3])
