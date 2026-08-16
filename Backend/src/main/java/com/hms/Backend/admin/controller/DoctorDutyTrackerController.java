package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.service.DoctorDutyTrackerService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/doctor")
public class DoctorDutyTrackerController {

    private final DoctorDutyTrackerService dutyTrackerService;

    public DoctorDutyTrackerController(DoctorDutyTrackerService dutyTrackerService) {
        this.dutyTrackerService = dutyTrackerService;
    }

    @GetMapping("/current-duty")
    public ResponseEntity<String> getCurrentDuty(@RequestParam String doctorId) {
        String currentDuty = dutyTrackerService.getCurrentDuty(doctorId);
        // Return as JSON string for easy frontend consumption
        return ResponseEntity.ok("{\"currentDuty\": \"" + currentDuty + "\"}");
    }
}
