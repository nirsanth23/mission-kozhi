package com.hms.Backend.receptionist.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import com.hms.Backend.admin.annotation.Auditable;
import java.util.Map;
import jakarta.validation.Valid;

import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.service.PatientRegistrationService;

@RestController
@RequestMapping("/api/patients")
public class PatientRegistrationController {
    // This controller provides API endpoints for the Receptionist to manage patients.

    @Autowired
    private PatientRegistrationService patientRegistrationService;

    // API to register a new patient.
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

    // API to get what the next Patient ID should be.
    @GetMapping("/next-id")
    public ResponseEntity<Map<String, String>> getNextPatientId() {
        // Fetch the next available patient ID from the service
        String nextId = patientRegistrationService.getNextPatientId();
        return ResponseEntity.ok(Map.of("patientId", nextId));
    }

    // API to retrieve a specific patient by their unique ID
    @GetMapping("/{patientId}")
    @Auditable(action = "VIEW", module = "Receptionist Portal")
    public ResponseEntity<?> getPatientByPatientId(@PathVariable String patientId) {
        java.util.Optional<PatientRegistration> patient = patientRegistrationService.getPatientById(patientId);
        if (patient.isPresent()) {
            return ResponseEntity.ok(patient.get());
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Patient not found");
    }

    // API to retrieve all registered patients
    @GetMapping("/all")
    public ResponseEntity<java.util.List<PatientRegistration>> getAllPatients() {
        return ResponseEntity.ok(patientRegistrationService.getAllPatients());
    }

    // API to check if a patient exists by NIC
    @GetMapping("/nic/{nic}")
    @Auditable(action = "VIEW", module = "Receptionist Portal")
    public ResponseEntity<?> getPatientByNic(@PathVariable String nic) {
        PatientRegistration patient = patientRegistrationService.getPatientByNic(nic);
        if (patient != null) {
            return ResponseEntity.ok(patient);
        }
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Patient not found");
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

    @PutMapping("/{patientId}/insurance")
    public ResponseEntity<?> updatePatientInsurance(@PathVariable String patientId, @RequestBody Map<String, String> payload) {
        try {
            String provider = payload.get("insuranceProvider");
            String policy = payload.get("insurancePolicyNumber");
            String coverage = payload.get("insuranceCoverageType");
            PatientRegistration updatedPatient = patientRegistrationService.updateInsurance(patientId, provider, policy, coverage);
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