package com.hms.Backend.admin.controller;

import com.hms.Backend.admin.dto.AuditStatsDto;
import com.hms.Backend.admin.model.AuditLog;
import com.hms.Backend.admin.service.AuditLogService;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVPrinter;
import org.springframework.data.domain.Page;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.io.IOException;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/admin/audit-logs")
@RequiredArgsConstructor
@PreAuthorize("hasRole('ADMIN')")
public class AuditLogController {

    private final AuditLogService auditLogService;

    @GetMapping
    public ResponseEntity<Page<AuditLog>> getAuditLogs(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String userRole,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        return ResponseEntity.ok(auditLogService.getAuditLogs(username, action, module, userRole, status, fromDate, toDate, page, size));
    }

    @GetMapping("/stats")
    public ResponseEntity<AuditStatsDto> getAuditStats() {
        return ResponseEntity.ok(auditLogService.getAuditStats());
    }

    @PreAuthorize("hasRole('ADMIN')")
    @GetMapping("/export/csv")
    public void exportCSV(
            @RequestParam(required = false) String username,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String module,
            @RequestParam(required = false) String userRole,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fromDate,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate toDate,
            HttpServletResponse response
    ) throws IOException {
        response.setContentType("text/csv");
        response.setHeader("Content-Disposition", "attachment; filename=\"audit-logs.csv\"");

        List<AuditLog> logs = auditLogService.getAuditLogsList(username, action, module, userRole, status, fromDate, toDate);

        try (CSVPrinter csvPrinter = new CSVPrinter(response.getWriter(), CSVFormat.DEFAULT.withHeader(
                "ID", "Username", "Role", "Action", "Module", "Description", "IP Address", "Timestamp", "Status"
        ))) {
            for (AuditLog log : logs) {
                csvPrinter.printRecord(
                        log.getId(),
                        log.getUsername(),
                        log.getUserRole(),
                        log.getAction(),
                        log.getModule(),
                        log.getDescription(),
                        log.getIpAddress(),
                        log.getTimestamp(),
                        log.getStatus()
                );
            }
        }
    }
}
