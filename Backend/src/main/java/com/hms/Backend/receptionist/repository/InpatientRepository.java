package com.hms.Backend.receptionist.repository;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.receptionist.model.Inpatient;

@Repository
public interface InpatientRepository extends JpaRepository<Inpatient, Long> {
    List<Inpatient> findAllByOrderByIdDesc();
    List<Inpatient> findByWard(String ward);
    List<Inpatient> findByWardIgnoreCaseAndStatusIgnoreCaseOrderByCreatedAtDesc(String ward, String status);
    List<Inpatient> findByWardInAndStatusIgnoreCaseOrderByCreatedAtDesc(java.util.List<String> wards, String status);
    List<Inpatient> findByWardIgnoreCaseAndDischargeDateIsNullOrderByCreatedAtDesc(String ward);
    List<Inpatient> findByWardInAndDischargeDateIsNullOrderByCreatedAtDesc(java.util.List<String> wards);
    boolean existsByPatientId(String patientId);
    List<Inpatient> findByStatusNot(String status);
    List<Inpatient> findByRoomAndStatusNot(String room, String status);
    List<Inpatient> findByWardAndStatusNot(String ward, String status);
    java.util.Optional<Inpatient> findFirstByPatientIdAndStatusOrderByCreatedAtDesc(String patientId, String status);
    java.util.Optional<Inpatient> findFirstByPatientIdAndStatusNotOrderByCreatedAtDesc(String patientId, String status);
}
