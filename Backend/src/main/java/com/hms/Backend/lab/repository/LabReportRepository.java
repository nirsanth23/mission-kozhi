package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface LabReportRepository extends JpaRepository<LabReport, Long> {
    Optional<LabReport> findByRequestId(Long requestId);
}
