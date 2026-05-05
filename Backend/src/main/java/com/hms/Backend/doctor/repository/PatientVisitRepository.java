package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.PatientVisit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface PatientVisitRepository extends JpaRepository<PatientVisit, Long> {
    
    @Query("SELECT pv FROM PatientVisit pv WHERE pv.patientCode = :patientCode ORDER BY pv.visitDate DESC")
    List<PatientVisit> findByPatientCodeOrderByVisitDateDesc(@Param("patientCode") String patientCode);
    
    @Query("SELECT pv FROM PatientVisit pv WHERE pv.doctorCode = :doctorCode ORDER BY pv.visitDate DESC")
    List<PatientVisit> findByDoctorCodeOrderByVisitDateDesc(@Param("doctorCode") String doctorCode);
    
    @Query("SELECT pv FROM PatientVisit pv WHERE pv.patientCode = :patientCode AND pv.doctorCode = :doctorCode ORDER BY pv.visitDate DESC")
    List<PatientVisit> findByPatientCodeAndDoctorCodeOrderByVisitDateDesc(@Param("patientCode") String patientCode, @Param("doctorCode") String doctorCode);

    @Query("SELECT pv FROM PatientVisit pv WHERE pv.patientCode = :patientCode AND pv.doctorCode = :doctorCode AND pv.visitType = 'consultation' AND lower(pv.status) = 'pending' ORDER BY pv.createdAt DESC")
    List<PatientVisit> findPendingConsultationVisits(@Param("patientCode") String patientCode, @Param("doctorCode") String doctorCode);
}
