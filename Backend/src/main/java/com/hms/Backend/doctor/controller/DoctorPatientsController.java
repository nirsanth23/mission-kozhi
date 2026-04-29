package com.hms.Backend.doctor.controller;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.stream.Collectors;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.hms.Backend.doctor.service.ObservationService;
import com.hms.Backend.receptionist.model.PatientRegistration;
import com.hms.Backend.receptionist.model.Inpatient;
import com.hms.Backend.receptionist.repository.InpatientRepository;
import com.hms.Backend.receptionist.repository.PatientRegistrationRepository;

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

        // Registered / created date from patient registration
        map.put("registeredDate", patient.getCreatedAt());
        
        return map;
    }

    @GetMapping("/emergency")
    public ResponseEntity<List<Map<String, Object>>> getEmergencyInpatients() {
        List<Inpatient> inpatients = inpatientRepository.findByWardIgnoreCaseAndDischargeDateIsNullOrderByCreatedAtDesc("ICU");

        List<Map<String, Object>> response = inpatients.stream().map(ip -> {
            Map<String, Object> map = new HashMap<>();
            map.put("id", ip.getPatientId());
            map.put("patientCode", ip.getPatientId());
            map.put("name", ip.getPatientName());
            map.put("ward", ip.getWard());
            map.put("bedNumber", ip.getRoom());
            map.put("department", ip.getDiagnosis());
            map.put("admittedOn", ip.getAdmissionDate());
            map.put("isInpatient", true);

            Optional<PatientRegistration> reg = patientRegistrationRepository.findByPatientId(ip.getPatientId());
            reg.ifPresent(p -> {
                map.put("age", p.getAge());
                map.put("mobileNumber", p.getMobileNumber());
                map.put("registeredDate", p.getCreatedAt());
            });

            return map;
        }).collect(Collectors.toList());

        return ResponseEntity.ok(response);
    }
}
