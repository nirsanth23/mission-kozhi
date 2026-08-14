package com.hms.Backend.doctor.controller;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import com.hms.Backend.admin.model.Doctor;
import com.hms.Backend.admin.repository.DoctorRepository;
import com.hms.Backend.doctor.model.PatientDietPlan;
import com.hms.Backend.doctor.repository.PatientDietPlanRepository;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/diet-plans")
public class PatientDietPlanController {

    @Autowired
    private PatientDietPlanRepository repository;

    @Autowired
    private DoctorRepository doctorRepository;

    private Doctor resolveCurrentDoctor() {
        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        if (authentication != null && authentication.isAuthenticated()
            && authentication.getName() != null
            && !"anonymousUser".equalsIgnoreCase(authentication.getName())) {
            String username = authentication.getName().trim();

            return doctorRepository.findByDoctorId(username)
                .or(() -> doctorRepository.findByEmailIgnoreCase(username))
                .or(() -> doctorRepository.findByDoctorId("HMS-DOC-001"))
                .or(() -> doctorRepository.findTopByOrderByIdAsc())
                .orElse(null);
        }

        return doctorRepository.findByDoctorId("HMS-DOC-001")
            .or(() -> doctorRepository.findTopByOrderByIdAsc())
            .orElse(null);
    }

    @GetMapping("/doctor/{doctorId}")
    public ResponseEntity<List<PatientDietPlan>> getDietPlans(@PathVariable String doctorId) {
        return ResponseEntity.ok(repository.findByDoctorIdOrderByIdDesc(doctorId));
    }

    @PostMapping
    public ResponseEntity<PatientDietPlan> saveDietPlan(@RequestBody PatientDietPlan plan) {
        Doctor currentDoc = resolveCurrentDoctor();
        if (currentDoc != null) {
            plan.setDoctorId(currentDoc.getDoctorId());
            plan.setDoctorName(currentDoc.getName());
        }
        return ResponseEntity.ok(repository.save(plan));
    }
}
