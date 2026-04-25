package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.PhysiotherapyAppointment;
import com.hms.Backend.receptionist.service.PhysiotherapyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/physiotherapy")
@CrossOrigin(origins = "*")
public class PhysiotherapyController {

    @Autowired
    private PhysiotherapyService physiotherapyService;

    @PostMapping("/appointments")
    public ResponseEntity<PhysiotherapyAppointment> createAppointment(@RequestBody PhysiotherapyAppointment appointment) {
        return ResponseEntity.ok(physiotherapyService.createAppointment(appointment));
    }

    @GetMapping("/appointments")
    public ResponseEntity<List<PhysiotherapyAppointment>> getAllAppointments() {
        return ResponseEntity.ok(physiotherapyService.getAllAppointments());
    }

    @GetMapping("/appointments/{id}")
    public ResponseEntity<PhysiotherapyAppointment> getAppointmentById(@PathVariable Long id) {
        return physiotherapyService.getAppointmentById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/appointments/{id}")
    public ResponseEntity<PhysiotherapyAppointment> updateAppointment(@PathVariable Long id, @RequestBody PhysiotherapyAppointment appointmentDetails) {
        return ResponseEntity.ok(physiotherapyService.updateAppointment(id, appointmentDetails));
    }

    @DeleteMapping("/appointments/{id}")
    public ResponseEntity<Void> deleteAppointment(@PathVariable Long id) {
        physiotherapyService.deleteAppointment(id);
        return ResponseEntity.ok().build();
    }
}
