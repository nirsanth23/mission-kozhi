import sys

file_path = 'Frontend/src/features/admin/components/ward/RoomCard.jsx'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

target = '<p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{room.roomCategory} Unit | {room.roomType}</p>'
replacement = '<p className="text-xs text-gray-400 font-bold uppercase tracking-widest">{room.roomCategory} Unit</p>'

if target in content:
    content = content.replace(target, replacement)
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Updated RoomCard successfully")
else:
    print("Target not found in RoomCard")
