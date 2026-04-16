package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseLabRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseLabRequestRepository extends JpaRepository<NurseLabRequest, Integer> {
    
    List<NurseLabRequest> findByPatientIdOrderByRequestedAtDesc(String patientId);
    
    List<NurseLabRequest> findByRequestedByNurseIdOrderByRequestedAtDesc(Integer nurseId);
    
    List<NurseLabRequest> findByStatusOrderByRequestedAtDesc(String status);
    
    @Query("SELECT lr FROM NurseLabRequest lr WHERE lr.patientId = :patientId AND lr.status = :status")
    List<NurseLabRequest> findByPatientAndStatus(@Param("patientId") String patientId, @Param("status") String status);
    
    @Query("SELECT lr FROM NurseLabRequest lr WHERE lr.urgency = :urgency ORDER BY lr.requestedAt DESC")
    List<NurseLabRequest> findByUrgency(@Param("urgency") String urgency);
}
