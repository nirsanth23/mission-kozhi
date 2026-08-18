package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.PatientAllergy;
import com.hms.Backend.doctor.service.PatientAllergyService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/allergies")
@CrossOrigin(origins = "*", allowedHeaders = "*")
public class PatientAllergyController {

    @Autowired
    private PatientAllergyService patientAllergyService;

    @PostMapping("/patient/{patientId}")
    public ResponseEntity<?> addPatientAllergy(
            @PathVariable String patientId,
            @RequestBody Map<String, String> payload) {
        try {
            String allergyDetails = payload.get("allergies");
            if (allergyDetails == null || allergyDetails.trim().isEmpty()) {
                return ResponseEntity.badRequest().body("Allergy details cannot be empty.");
            }
            PatientAllergy allergy = patientAllergyService.addAllergy(patientId, allergyDetails);
            return ResponseEntity.ok(allergy);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}
