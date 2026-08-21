package com.hms.Backend.lab.repository;

import com.hms.Backend.lab.model.LabResult;
import com.hms.Backend.lab.model.enums.LabResultStatus;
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
           "AND r.resultStatus = com.hms.Backend.lab.model.enums.LabResultStatus.RELEASED " +
           "ORDER BY r.submittedAt DESC")
    List<LabResult> findHistoryByPatientCodeAndTestCode(
            @Param("patientCode") String patientCode,
            @Param("testCode") String testCode);

    /**
     * Find a draft result for a specific request item.
     */
    Optional<LabResult> findByRequestItemIdAndResultStatus(Long requestItemId, LabResultStatus status);

    /**
     * Find all results pending validation, excluding those submitted by a given user,
     * matching the specified lab department category. Enforces professional peer validation separation.
     */
    @Query("SELECT r FROM LabResult r " +
           "JOIN r.requestItem i " +
           "JOIN DoctorLabTest t ON i.testCode = t.testCode " +
           "WHERE r.resultStatus = :status " +
           "AND r.submittedBy <> :excludeUsername " +
           "AND t.labCategory = :category " +
           "ORDER BY r.submittedAt ASC")
    List<LabResult> findPendingValidationExcludingUserAndLabCategory(
            @Param("status") LabResultStatus status,
            @Param("excludeUsername") String excludeUsername,
            @Param("category") com.hms.Backend.lab.model.enums.LabCategory category);
}
