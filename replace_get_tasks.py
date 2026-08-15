import sys

file_path = 'Backend/src/main/java/com/hms/Backend/nurse/controller/NursePatientController.java'

with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# Extract the block to replace
start_idx = content.find("@GetMapping(\"/tasks\")")
if start_idx != -1:
    end_idx = content.find("    @PostMapping(\"/tasks\")", start_idx)
    old_block = content[start_idx:end_idx]
    
    new_block = """@GetMapping("/tasks")
    public ResponseEntity<List<NurseTask>> getTasks(@RequestParam(required = false) String nurseId) {
        String queryNurseId = (nurseId == null || nurseId.trim().isEmpty()) ? "nurse" : nurseId;
        List<NurseTask> tasks = nurseTaskRepository.findByNurseIdOrderByCreatedAtAsc(queryNurseId);
        
        // Dynamically fetch actual assigned patients for this nurse
        List<com.hms.Backend.nurse.dto.NursePatientResponseDto> patients = nursePatientService.getPatientsForNurse(queryNurseId);
        
        boolean addedNewTasks = false;
        
        if (patients != null && !patients.isEmpty()) {
            for (com.hms.Backend.nurse.dto.NursePatientResponseDto patient : patients) {
                String bedOrRoom = patient.getBed() != null ? patient.getBed() : (patient.getRoom() != null ? patient.getRoom() : "Ward");
                String expectedSubtitle = "Bed " + bedOrRoom + " - " + patient.getPatientName();
                
                // Check if an initial task for this patient already exists (to avoid duplicates)
                boolean exists = tasks.stream().anyMatch(t -> 
                    t.getSubtitle() != null && t.getSubtitle().equals(expectedSubtitle)
                );
                
                if (!exists) {
                    NurseTask t = new NurseTask();
                    t.setNurseId(queryNurseId);
                    t.setTaskTime("Pending"); 
                    t.setTitle("Initial Assessment & Vitals");
                    t.setSubtitle(expectedSubtitle);
                    t.setCompleted(false);
                    
                    nurseTaskRepository.save(t);
                    addedNewTasks = true;
                }
            }
        }
        
        // Note: If no patients are assigned, tasks will be completely empty (correct behavior)
        
        if (addedNewTasks) {
            // Re-fetch to guarantee ID assignments and correct ordering
            tasks = nurseTaskRepository.findByNurseIdOrderByCreatedAtAsc(queryNurseId);
        }
        
        return ResponseEntity.ok(tasks);
    }

"""
    
    content = content[:start_idx] + new_block + content[end_idx:]
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(content)
    print("Replaced getTasks successfully.")
else:
    print("Could not find @GetMapping(\"/tasks\")")

