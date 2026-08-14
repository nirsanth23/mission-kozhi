package com.hms.Backend.admin.repository;

import com.hms.Backend.admin.model.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    @Query("SELECT a FROM AuditLog a WHERE " +
           "(cast(:username as text) IS NULL OR cast(:username as text) = '' OR LOWER(a.username) LIKE LOWER(CONCAT('%', LOWER(cast(:username as text)), '%'))) AND " +
           "(cast(:action as text) IS NULL OR cast(:action as text) = '' OR a.action = cast(:action as text)) AND " +
           "(cast(:module as text) IS NULL OR cast(:module as text) = '' OR a.module = cast(:module as text)) AND " +
           "(cast(:userRole as text) IS NULL OR cast(:userRole as text) = '' OR a.userRole = cast(:userRole as text)) AND " +
           "(cast(:status as text) IS NULL OR cast(:status as text) = '' OR a.status = cast(:status as text)) AND " +
           "(cast(:fromDate as timestamp) IS NULL OR a.timestamp >= :fromDate) AND " +
           "(cast(:toDate as timestamp) IS NULL OR a.timestamp <= :toDate)")
    Page<AuditLog> findFilteredLogs(
        @Param("username") String username,
        @Param("action") String action,
        @Param("module") String module,
        @Param("userRole") String userRole,
        @Param("status") String status,
        @Param("fromDate") LocalDateTime fromDate,
        @Param("toDate") LocalDateTime toDate,
        Pageable pageable
    );

    @Query("SELECT a FROM AuditLog a WHERE " +
           "(cast(:username as text) IS NULL OR cast(:username as text) = '' OR LOWER(a.username) LIKE LOWER(CONCAT('%', LOWER(cast(:username as text)), '%'))) AND " +
           "(cast(:action as text) IS NULL OR cast(:action as text) = '' OR a.action = cast(:action as text)) AND " +
           "(cast(:module as text) IS NULL OR cast(:module as text) = '' OR a.module = cast(:module as text)) AND " +
           "(cast(:userRole as text) IS NULL OR cast(:userRole as text) = '' OR a.userRole = cast(:userRole as text)) AND " +
           "(cast(:status as text) IS NULL OR cast(:status as text) = '' OR a.status = cast(:status as text)) AND " +
           "(cast(:fromDate as timestamp) IS NULL OR a.timestamp >= :fromDate) AND " +
           "(cast(:toDate as timestamp) IS NULL OR a.timestamp <= :toDate) " +
           "ORDER BY a.timestamp DESC")
    List<AuditLog> findFilteredLogsList(
        @Param("username") String username,
        @Param("action") String action,
        @Param("module") String module,
        @Param("userRole") String userRole,
        @Param("status") String status,
        @Param("fromDate") LocalDateTime fromDate,
        @Param("toDate") LocalDateTime toDate
    );

    long countByStatus(String status);

    long countByTimestampBetween(LocalDateTime start, LocalDateTime end);

    long countByStatusAndTimestampBetween(String status, LocalDateTime start, LocalDateTime end);
}
