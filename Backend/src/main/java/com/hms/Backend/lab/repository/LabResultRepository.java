package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabResult;
import com.hms.Backend.doctor.model.DoctorLabRequestItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface LabResultRepository extends JpaRepository<LabResult, Long> {
    Optional<LabResult> findByRequestItem(DoctorLabRequestItem requestItem);
    Optional<LabResult> findByRequestItemId(Long requestItemId);

    /**
     * Fetch all completed results for a given patient and test code,
     * ordered most-recent first. Used for Previous Test History panel.
     */
    @Query("SELECT r FROM LabResult r " +
           "JOIN r.requestItem i " +
           "JOIN i.request req " +
           "WHERE req.patientCode = :patientCode " +
           "AND i.testCode = :testCode " +
           "ORDER BY r.submittedAt DESC")
    List<LabResult> findHistoryByPatientCodeAndTestCode(
            @Param("patientCode") String patientCode,
            @Param("testCode") String testCode);
}
