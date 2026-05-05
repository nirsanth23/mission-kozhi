package com.hms.Backend.doctor.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.model.DoctorPatient;
import com.hms.Backend.doctor.repository.DoctorPatientRepository;

import java.time.LocalDate;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/test")
public class TestDataController {

    @Autowired
    private DoctorRepository doctorRepository;

    @Autowired
    private DoctorPatientRepository doctorPatientRepository;

    @PostMapping("/init-data")
    // Handles the business logic to initialize the test data
    public ResponseEntity<Map<String, String>> initializeTestData() {
        Map<String, String> response = new HashMap<>();
        
        try {
            // Check if data already exists
            if (doctorRepository.count() > 0) {
                response.put("status", "Data already exists");
                response.put("message", "Database already populated");
                return ResponseEntity.ok(response);
            }

            // Create test doctor
            Doctor doctor = new Doctor();
            doctor.setDoctorId("HMS-DOC-001");
            doctor.setName("Dr. John Doe");
            doctor.setNic("123456789V");
            doctor.setDob("1985-05-15");
            doctor.setPhoneCode("+1");
            doctor.setPhone("234-567-8900");
            doctor.setEmail("johndoe@hospital.com");
            doctor.setSpecialization("General Medicine");
            doctor.setLicenseNumber("LIC-2024-001");
            doctor.setStatus("Available");
            doctor.setQualifications("MBBS, MD");
            doctor.setBio("Experienced general practitioner with 10+ years of experience");
            doctor.setWardNumber("ICU");
            
            Doctor savedDoctor = doctorRepository.save(doctor);

            // Create test patients
            DoctorPatient patient1 = new DoctorPatient();
            patient1.setPatientCode("P001");
            patient1.setName("John Smith");
            patient1.setNic("123456789V");
            patient1.setMobileNumber("0712345678");
            patient1.setDateOfBirth(LocalDate.of(1985, 5, 15));
            patient1.setAdmittedOn(LocalDate.of(2026, 4, 19));
            doctorPatientRepository.save(patient1);

            DoctorPatient patient2 = new DoctorPatient();
            patient2.setPatientCode("P002");
            patient2.setName("Maria Garcia");
            patient2.setNic("987654321V");
            patient2.setMobileNumber("0787654321");
            patient2.setDateOfBirth(LocalDate.of(1990, 8, 22));
            patient2.setAdmittedOn(LocalDate.of(2026, 4, 18));
            doctorPatientRepository.save(patient2);

            response.put("status", "success");
            response.put("message", "Test data initialized successfully");
            response.put("doctors", "1");
            response.put("patients", "2");
            
            return ResponseEntity.ok(response);
        } catch (Exception e) {
            response.put("status", "error");
            response.put("message", e.getMessage());
            return ResponseEntity.status(500).body(response);
        }
    }
}
