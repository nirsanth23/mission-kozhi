package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.Emergency;
import com.hms.Backend.receptionist.service.EmergencyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/receptionist/emergency")
public class EmergencyController {

    @Autowired
    private EmergencyService emergencyService;

    @PostMapping("/create")
    public ResponseEntity<Emergency> createEmergency(@RequestBody Emergency emergency) {
        try {
            Emergency saved = emergencyService.createEmergency(emergency);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/all")
    public ResponseEntity<List<Emergency>> getAll() {
        return ResponseEntity.ok(emergencyService.getAll());
    }

    @PutMapping("/update/{id}")
    public ResponseEntity<Emergency> updateEmergency(@PathVariable Long id, @RequestBody Emergency emergency) {
        try {
            Emergency updated = emergencyService.updateEmergency(id, emergency);
            return ResponseEntity.ok(updated);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @DeleteMapping("/delete/{id}")
    public ResponseEntity<Void> deleteEmergency(@PathVariable Long id) {
        try {
            emergencyService.deleteEmergency(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
