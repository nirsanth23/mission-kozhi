package com.hms.Backend.controller;

import com.hms.Backend.model.Nurse;
import com.hms.Backend.repository.NurseRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/nurses")
@CrossOrigin(origins = "http://localhost:5173")
public class NurseController {

    private final NurseRepository nurseRepository;

    public NurseController(NurseRepository nurseRepository) {
        this.nurseRepository = nurseRepository;
    }

    // GET all nurses
    @GetMapping
    public List<Nurse> getAllNurses() {
        return nurseRepository.findAll();
    }

    // GET nurse by ID
    @GetMapping("/{id}")
    public ResponseEntity<Nurse> getNurseById(@PathVariable Long id) {
        return nurseRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // POST - create a new nurse
    @PostMapping
    public Nurse createNurse(@RequestBody Nurse nurse) {
        return nurseRepository.save(nurse);
    }

    // PUT - update a nurse
    @PutMapping("/{id}")
    public ResponseEntity<Nurse> updateNurse(@PathVariable Long id, @RequestBody Nurse nurseDetails) {
        return nurseRepository.findById(id)
                .map(nurse -> {
                    nurse.setName(nurseDetails.getName());
                    nurse.setEmpId(nurseDetails.getEmpId());
                    nurse.setDepartment(nurseDetails.getDepartment());
                    nurse.setPhoneNumber(nurseDetails.getPhoneNumber());
                    nurse.setStatus(nurseDetails.getStatus());
                    return ResponseEntity.ok(nurseRepository.save(nurse));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    // DELETE - delete a nurse
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteNurse(@PathVariable Long id) {
        return nurseRepository.findById(id)
                .map(nurse -> {
                    nurseRepository.delete(nurse);
                    return ResponseEntity.ok().<Void>build();
                })
                .orElse(ResponseEntity.notFound().build());
    }
}
