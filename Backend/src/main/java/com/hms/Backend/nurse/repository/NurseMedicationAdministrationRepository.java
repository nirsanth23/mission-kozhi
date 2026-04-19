package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseMedicationAdministration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface NurseMedicationAdministrationRepository extends JpaRepository<NurseMedicationAdministration, Integer> {
    
    List<NurseMedicationAdministration> findByPatientIdOrderByAdministeredTimeDesc(String patientId);
    
    List<NurseMedicationAdministration> findByAdministeredByNurseIdOrderByAdministeredTimeDesc(Integer nurseId);
    
    @Query("SELECT m FROM NurseMedicationAdministration m WHERE m.patientId = :patientId " +
           "AND m.administeredTime BETWEEN :startTime AND :endTime " +
           "ORDER BY m.administeredTime DESC")
    List<NurseMedicationAdministration> findMedicationsByPatientAndDateRange(
        @Param("patientId") String patientId,
        @Param("startTime") LocalDateTime startTime,
        @Param("endTime") LocalDateTime endTime
    );
    
    @Query("SELECT m FROM NurseMedicationAdministration m WHERE m.administrationStatus = :status")
    List<NurseMedicationAdministration> findByStatus(@Param("status") String status);
    
    @Query("SELECT m FROM NurseMedicationAdministration m WHERE m.patientId = :patientId AND m.medicationId = :medicationId " +
           "ORDER BY m.administeredTime DESC")
    List<NurseMedicationAdministration> findMedicationHistoryForPatient(
        @Param("patientId") String patientId,
        @Param("medicationId") Integer medicationId
    );
}
