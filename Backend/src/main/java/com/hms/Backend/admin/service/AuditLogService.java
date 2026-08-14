package com.hms.Backend.admin.service;

import com.hms.Backend.admin.dto.AuditStatsDto;
import com.hms.Backend.admin.model.AuditLog;
import com.hms.Backend.admin.repository.AuditLogRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class AuditLogService {

    private final AuditLogRepository repository;

    @Transactional
    public AuditLog logAction(String username, String userRole, String action, String module, String description, String ipAddress, String status) {
        AuditLog log = new AuditLog();
        log.setUsername(username != null ? username : "anonymous");
        log.setUserRole(userRole != null ? userRole : "UNKNOWN");
        log.setAction(action);
        log.setModule(module);
        log.setDescription(description);
        log.setIpAddress(ipAddress);
        log.setStatus(status);
        log.setTimestamp(LocalDateTime.now());
        return repository.save(log);
    }

    public Page<AuditLog> getAuditLogs(String username, String action, String module, String userRole, String status, LocalDate fromDate, LocalDate toDate, int page, int size) {
        LocalDateTime startDateTime = fromDate != null ? fromDate.atStartOfDay() : null;
        LocalDateTime endDateTime = toDate != null ? toDate.atTime(LocalTime.MAX) : null;
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "timestamp"));
        return repository.findFilteredLogs(username, action, module, userRole, status, startDateTime, endDateTime, pageable);
    }

    public List<AuditLog> getAuditLogsList(String username, String action, String module, String userRole, String status, LocalDate fromDate, LocalDate toDate) {
        LocalDateTime startDateTime = fromDate != null ? fromDate.atStartOfDay() : null;
        LocalDateTime endDateTime = toDate != null ? toDate.atTime(LocalTime.MAX) : null;
        return repository.findFilteredLogsList(username, action, module, userRole, status, startDateTime, endDateTime);
    }

    public AuditStatsDto getAuditStats() {
        LocalDateTime startOfToday = LocalDate.now().atStartOfDay();
        LocalDateTime endOfToday = LocalDate.now().atTime(LocalTime.MAX);

        long totalToday = repository.countByTimestampBetween(startOfToday, endOfToday);
        long alertCount = repository.countByStatusAndTimestampBetween("FAILURE", startOfToday, endOfToday);

        long totalCount = repository.count();
        long successCount = repository.countByStatus("SUCCESS");
        double securityScore = totalCount > 0 ? ((double) successCount / totalCount) * 100 : 100.0;

        return new AuditStatsDto(totalToday, securityScore, 90, alertCount);
    }
}
