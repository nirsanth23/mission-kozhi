package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabReportPdf;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface LabReportPdfRepository extends JpaRepository<LabReportPdf, Long> {
    List<LabReportPdf> findByPatientCodeOrderByGeneratedAtDesc(String patientCode);
    Optional<LabReportPdf> findByRequestItemId(Long requestItemId);
    List<LabReportPdf> findByGeneratedByOrderByGeneratedAtDesc(String generatedBy);
}
