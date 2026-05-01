package com.hms.Backend.receptionist.repository;

import com.hms.Backend.receptionist.model.Inpatient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface InpatientRepository extends JpaRepository<Inpatient, Long> {
    List<Inpatient> findAllByOrderByIdDesc();
    List<Inpatient> findByWard(String ward);
    boolean existsByPatientId(String patientId);
    List<Inpatient> findByStatusNot(String status);
    List<Inpatient> findByRoomAndStatusNot(String room, String status);
    List<Inpatient> findByWardAndStatusNot(String ward, String status);
    java.util.Optional<Inpatient> findFirstByPatientIdAndStatusOrderByCreatedAtDesc(String patientId, String status);
}
