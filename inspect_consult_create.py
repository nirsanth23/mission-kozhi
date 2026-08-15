import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('if (activeServiceRoomTab === "CONSULTATION_ROOM") {')
end = content.find('await fetchInitialData();', idx)
print(content[idx:end])
