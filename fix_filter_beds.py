import sys
file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

start_idx = content.find('const filteredBeds = ')
end_idx = content.find('\n', start_idx)
old_filter = content[start_idx:end_idx]

new_filter = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];'

if old_filter and old_filter != new_filter:
    content = content.replace(old_filter, new_filter)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("filteredBeds fixed.")
else:
    print("filteredBeds not found or already fixed.")
