import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('setConsultationRooms(')
end = content.find(';', idx)
print(content[idx:end])
