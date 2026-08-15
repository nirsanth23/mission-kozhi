import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/ConsultationRoomController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

idx = content.find('@GetMapping')
end = content.find('return ResponseEntity.ok', idx)
print(content[idx:end+30])
