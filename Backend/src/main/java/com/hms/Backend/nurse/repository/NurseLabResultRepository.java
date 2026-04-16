package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseLabResult;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseLabResultRepository extends JpaRepository<NurseLabResult, Integer> {
    
    List<NurseLabResult> findByPatientIdOrderByResultDateDesc(String patientId);
    
    List<NurseLabResult> findByLabRequestIdOrderByResultDateDesc(Integer labRequestId);
    
    @Query("SELECT lr FROM NurseLabResult lr WHERE lr.patientId = :patientId AND lr.resultStatus = :status")
    List<NurseLabResult> findByPatientAndResultStatus(@Param("patientId") String patientId, @Param("status") String status);
    
    @Query("SELECT lr FROM NurseLabResult lr WHERE lr.testName = :testName AND lr.patientId = :patientId")
    List<NurseLabResult> findByTestNameAndPatient(@Param("testName") String testName, @Param("patientId") String patientId);
}
