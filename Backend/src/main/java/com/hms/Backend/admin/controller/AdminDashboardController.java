package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.AdminDashboardAlertDto;
import com.hms.Backend.admin.dto.AdminDashboardSummaryDto;
import com.hms.Backend.admin.service.AdminDashboardService;
import com.hms.Backend.lab.service.LabInventoryService;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin/dashboard")
@CrossOrigin(origins = {"http://localhost:5173", "http://localhost:5174"})
public class AdminDashboardController {

    @Autowired
    private AdminDashboardService dashboardService;

    @Autowired
    private LabInventoryService labInventoryService;

    @GetMapping("/summary")
    public ResponseEntity<AdminDashboardSummaryDto> getDashboardSummary() {
        return ResponseEntity.ok(dashboardService.getDashboardSummary());
    }

    @GetMapping("/alerts")
    public ResponseEntity<List<AdminDashboardAlertDto>> getDashboardAlerts() {
        return ResponseEntity.ok(dashboardService.getDashboardAlerts());
    }

    @PostMapping("/alerts/lab/{id}/acknowledge")
    public ResponseEntity<Void> acknowledgeLabAlert(@PathVariable Long id) {
        try {
            labInventoryService.acknowledgeAlert(id);
            return ResponseEntity.ok().build();
        } catch (Exception e) {
            return ResponseEntity.notFound().build();
        }
    }
}
