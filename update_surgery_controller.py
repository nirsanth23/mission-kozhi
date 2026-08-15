import sys

file_path = 'Backend/src/main/java/com/hms/Backend/admin/controller/SurgeryController.java'
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

content = content.replace('public ResponseEntity<Surgery> createSurgery', 'public ResponseEntity<?> createSurgery')
create_target = """    public ResponseEntity<?> createSurgery(@RequestBody Surgery surgery) {
        return ResponseEntity.ok(surgeryService.createSurgery(surgery));
    }"""
create_replacement = """    public ResponseEntity<?> createSurgery(@RequestBody Surgery surgery) {
        try {
            return ResponseEntity.ok(surgeryService.createSurgery(surgery));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        }
    }"""
content = content.replace(create_target, create_replacement)

content = content.replace('public ResponseEntity<Surgery> updateSurgery', 'public ResponseEntity<?> updateSurgery')
update_target = """    public ResponseEntity<?> updateSurgery(@PathVariable Long id, @RequestBody Surgery surgery) {
        try {
            return ResponseEntity.ok(surgeryService.updateSurgery(id, surgery));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }"""
update_replacement = """    public ResponseEntity<?> updateSurgery(@PathVariable Long id, @RequestBody Surgery surgery) {
        try {
            return ResponseEntity.ok(surgeryService.updateSurgery(id, surgery));
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(java.util.Map.of("message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.notFound().build();
        }
    }"""
content = content.replace(update_target, update_replacement)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
print("Updated SurgeryController successfully")
