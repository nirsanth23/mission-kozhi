import sys
file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/AdminSettingsController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

import_str = "import org.springframework.web.bind.annotation.RequestParam;\nimport java.util.List;\n"

if 'RequestParam' not in content:
    idx = content.find('import ')
    content = content[:idx] + import_str + content[idx:]

inject = """    @GetMapping("/next-room-number")
    public ResponseEntity<Integer> getNextRoomNumber(@RequestParam(defaultValue = "1") int floor) {
        int maxRoomNum = floor * 100;
        
        List<Integer> bedNumbers = jdbcTemplate.queryForList("SELECT bed_number FROM beds", Integer.class);
        List<String> consultNumbers = jdbcTemplate.queryForList("SELECT room_number FROM consultation_rooms", String.class);
        
        for (Integer num : bedNumbers) {
            if (num != null && num > maxRoomNum && num < (floor + 1) * 100) {
                maxRoomNum = num;
            }
        }
        
        for (String numStr : consultNumbers) {
            if (numStr != null && !numStr.trim().isEmpty()) {
                try {
                    int num = Integer.parseInt(numStr.replaceAll("[^0-9]", ""));
                    if (num > maxRoomNum && num < (floor + 1) * 100) {
                        maxRoomNum = num;
                    }
                } catch (Exception e) {}
            }
        }
        
        return ResponseEntity.ok(maxRoomNum + 1);
    }
"""

if 'getNextRoomNumber' not in content:
    class_idx = content.find('public class AdminSettingsController {')
    body_idx = content.find('{', class_idx) + 1
    content = content[:body_idx] + "\n" + inject + content[body_idx:]

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Added getNextRoomNumber to AdminSettingsController")
