import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/AdminSettingsController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('@DeleteMapping("/clear-all-rooms")', '@GetMapping("/clear-all-rooms")')

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Changed clear API to GET")
