package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.service.ObservationService;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/doctor/patients")
public class DoctorPatientsController {

    @Autowired
    private PatientRegistrationRepository patientRegistrationRepository;

    @Autowired
    private InpatientRepository inpatientRepository;

    @Autowired
    private ObservationService observationService;

    @GetMapping
    public ResponseEntity<List<Map<String, Object>>> getAllPatients(
            @RequestParam(name = "filter", required = false) String filter) {
        
        List<PatientRegistration> patients = patientRegistrationRepository.findAll();
        
        List<Map<String, Object>> response = patients.stream()
                .map(this::convertToMap)
                .collect(Collectors.toList());
        
        return ResponseEntity.ok(response);
    }

    @GetMapping("/{patientId}")
    public ResponseEntity<Map<String, Object>> getPatientByPatientId(@PathVariable String patientId) {
        Optional<PatientRegistration> patient = patientRegistrationRepository.findByPatientId(patientId);
        if (patient.isPresent()) {
            return ResponseEntity.ok(convertToMap(patient.get()));
        }
        return ResponseEntity.notFound().build();
    }

    private Map<String, Object> convertToMap(PatientRegistration patient) {
        Map<String, Object> map = new HashMap<>();
        map.put("id", patient.getPatientId());
        map.put("patientCode", patient.getPatientId());
        map.put("name", patient.getName());
        map.put("nic", patient.getNic());
        map.put("mobileNumber", patient.getMobileNumber());
        map.put("email", patient.getEmail());
        map.put("gender", patient.getGender());
        map.put("age", patient.getAge());
        map.put("address", patient.getAddress());
        map.put("emergencyContact", patient.getEmergencyContact());
        
        // Check if patient is an inpatient
        boolean isInpatient = inpatientRepository.existsByPatientId(patient.getPatientId());
        map.put("isInpatient", isInpatient);
        
        // Get latest observations for this patient
        var observations = observationService.getObservationsByPatientCode(patient.getPatientId());
        map.put("observations", observations);
        
        return map;
    }
}
