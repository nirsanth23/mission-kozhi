package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.Observation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ObservationRepository extends JpaRepository<Observation, Long> {
    
    @Query("SELECT o FROM Observation o WHERE o.visitId = :visitId ORDER BY o.recordedAt DESC")
    List<Observation> findByVisitIdOrderByRecordedAtDesc(@Param("visitId") Long visitId);
    
    @Query("SELECT o FROM Observation o WHERE o.visitId IN (SELECT pv.visitId FROM PatientVisit pv WHERE pv.patientCode = :patientCode) ORDER BY o.recordedAt DESC")
    List<Observation> findByPatientCodeOrderByRecordedAtDesc(@Param("patientCode") String patientCode);
}
