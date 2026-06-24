package com.hms.Backend.receptionist.controller;

import com.hms.Backend.receptionist.model.RescheduleCancel;
import com.hms.Backend.receptionist.service.RescheduleCancelService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/receptionist/reschedule-cancel")
public class RescheduleCancelController {

    @Autowired
    private RescheduleCancelService rescheduleCancelService;

    @PostMapping("/create")
    public ResponseEntity<RescheduleCancel> createLog(@RequestBody RescheduleCancel log) {
        try {
            RescheduleCancel saved = rescheduleCancelService.createLog(log);
            return ResponseEntity.ok(saved);
        } catch (Exception e) {
            return ResponseEntity.badRequest().build();
        }
    }

    @GetMapping("/appointment/{appointmentId}")
    public ResponseEntity<List<RescheduleCancel>> getLogsByAppointment(@PathVariable String appointmentId) {
        return ResponseEntity.ok(rescheduleCancelService.getLogsByAppointment(appointmentId));
    }
}
