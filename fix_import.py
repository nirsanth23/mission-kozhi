import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/AdminSettingsController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_str = "import org.springframework.http.ResponseEntity;\n"
if 'import org.springframework.http.ResponseEntity;' not in content:
    idx = content.find('import ')
    content = content[:idx] + import_str + content[idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Added ResponseEntity import")
