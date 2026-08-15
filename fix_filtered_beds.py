import sys

file_path = 'Frontend/src/features/admin/pages/AdminWard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

filteredBeds_bad = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) : [];'
filteredBeds_good = 'const filteredBeds = selectedArea ? (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => (b.wardUnit === selectedArea.name || b.wardId === selectedArea.realId || b.departmentId === selectedArea.realId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true)) : [];'
content = content.replace(filteredBeds_bad, filteredBeds_good)

currentAreaBeds_bad = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId));'
currentAreaBeds_good = 'const currentAreaBeds = (activeServiceRoomTab === "CONSULTATION_ROOM" ? consultationRooms : beds).filter(b => displayAreas.some(w => w.name === b.wardUnit || w.realId === b.wardId || w.realId === b.departmentId) && (isRoomBased && activeServiceRoomTab !== "CONSULTATION_ROOM" ? b.roomCategory === activeServiceRoomTab : true));'
content = content.replace(currentAreaBeds_bad, currentAreaBeds_good)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Fixed filtered beds successfully")
