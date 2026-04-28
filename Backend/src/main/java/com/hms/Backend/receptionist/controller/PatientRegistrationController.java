package com.hms.Backend.receptionist.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.Map;
import jakarta.validation.Valid;

import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.service.PatientRegistrationService;

@RestController
@RequestMapping("/api/patients")
public class PatientRegistrationController {

    @Autowired
    private PatientRegistrationService patientRegistrationService;

    @PostMapping("/register")
    public ResponseEntity<?> registerPatient(@Valid @RequestBody PatientRegistration patient) {
        try {
            PatientRegistration savedPatient = patientRegistrationService.registerPatient(patient);
            return new ResponseEntity<>(savedPatient, HttpStatus.CREATED);
        } catch (Exception e) {
            if (e.getMessage().contains("already exists")) {
                PatientRegistration existing = patientRegistrationService.getPatientByNic(patient.getNic());
                return ResponseEntity.status(HttpStatus.CONFLICT).body(existing);
            }
            return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
        }
    }

    @GetMapping("/next-id")
    public ResponseEntity<Map<String, String>> getNextPatientId() {
        String nextId = patientRegistrationService.getNextPatientId();
        return ResponseEntity.ok(Map.of("patientId", nextId));
    }

    @GetMapping("/{patientId}")
    public ResponseEntity<?> getPatientByPatientId(@PathVariable String patientId) {
        java.util.Optional<PatientRegistration> patient = patientRegistrationService.getPatientById(patientId);
        if (patient.isPresent()) {
            return ResponseEntity.ok(patient.get());
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Patient not found");
    }

    @GetMapping("/all")
    public ResponseEntity<java.util.List<PatientRegistration>> getAllPatients() {
        return ResponseEntity.ok(patientRegistrationService.getAllPatients());
    }

    @PutMapping("/{nic}")
    public ResponseEntity<?> updatePatient(@PathVariable String nic, @Valid @RequestBody PatientRegistration patient) {
        try {
            PatientRegistration updatedPatient = patientRegistrationService.updatePatient(nic, patient);
            return ResponseEntity.ok(updatedPatient);
        } catch (Exception e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
        }
    }

    @DeleteMapping("/{nic}")
    public ResponseEntity<?> deletePatient(@PathVariable String nic) {
        try {
            patientRegistrationService.deletePatient(nic);
            return ResponseEntity.ok(Map.of("message", "Patient deleted successfully"));
        } catch (Exception e) {
            return new ResponseEntity<>(e.getMessage(), HttpStatus.BAD_REQUEST);
        }
    }
}
