import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/AdminSettingsController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_str = "import org.springframework.beans.factory.annotation.Autowired;\nimport org.springframework.jdbc.core.JdbcTemplate;\n"

if 'JdbcTemplate' not in content:
    idx = content.find('import ')
    content = content[:idx] + import_str + content[idx:]

class_idx = content.find('public class AdminSettingsController {')

if 'private final JdbcTemplate jdbcTemplate;' not in content:
    inject = """    @Autowired
    private JdbcTemplate jdbcTemplate;

    @DeleteMapping("/clear-all-rooms")
    public ResponseEntity<String> clearAllRooms() {
        jdbcTemplate.execute("DELETE FROM consultation_rooms");
        jdbcTemplate.execute("DELETE FROM beds");
        return ResponseEntity.ok("Cleared all rooms");
    }
"""
    body_idx = content.find('{', class_idx) + 1
    content = content[:body_idx] + "\n" + inject + content[body_idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Added clear endpoint")
