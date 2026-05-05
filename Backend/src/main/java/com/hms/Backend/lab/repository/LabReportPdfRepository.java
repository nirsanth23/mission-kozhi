package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabReportPdf;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface LabReportPdfRepository extends JpaRepository<LabReportPdf, Long> {
    List<LabReportPdf> findByPatientCodeOrderByGeneratedAtDesc(String patientCode);

    Optional<LabReportPdf> findByRequestItemId(Long requestItemId);

    @Query("SELECT r FROM LabReportPdf r WHERE " +
            "r.labCategory = :labCategory " +
            "AND (cast(:patientCode as text) IS NULL OR r.patientCode = :patientCode) " +
            "AND (cast(:testName as text) IS NULL OR LOWER(r.testName) = LOWER(cast(:testName as text))) " +
            "AND r.generatedAt >= :fromDate " +
            "AND r.generatedAt <= :toDate " +
            "ORDER BY r.generatedAt DESC")
    List<LabReportPdf> findFilteredReports(
            @Param("labCategory") String labCategory,
            @Param("patientCode") String patientCode,
            @Param("testName") String testName,
            @Param("fromDate") LocalDateTime fromDate,
            @Param("toDate") LocalDateTime toDate
    );
}
