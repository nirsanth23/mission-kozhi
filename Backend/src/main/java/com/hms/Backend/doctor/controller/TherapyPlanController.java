package com.hms.Backend.doctor.controller;

import com.hms.Backend.doctor.model.TherapyPlan;
import com.hms.Backend.doctor.service.TherapyPlanService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/doctor/therapy-plans")
@RequiredArgsConstructor
public class TherapyPlanController {

    private final TherapyPlanService therapyPlanService;

    @GetMapping
    public ResponseEntity<List<TherapyPlan>> getAllTherapyPlans() {
        return ResponseEntity.ok(therapyPlanService.getAllTherapyPlans());
    }

    @GetMapping("/doctor/{doctorCode}")
    public ResponseEntity<List<TherapyPlan>> getPlansByDoctor(@PathVariable String doctorCode) {
        return ResponseEntity.ok(therapyPlanService.getPlansByDoctor(doctorCode));
    }

    @PostMapping
    public ResponseEntity<TherapyPlan> createTherapyPlan(@RequestBody TherapyPlan plan) {
        return ResponseEntity.ok(therapyPlanService.createTherapyPlan(plan));
    }
}
