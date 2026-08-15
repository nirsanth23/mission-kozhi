package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DressingRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;

@Repository
public interface DressingRequestRepository extends JpaRepository<DressingRequest, Long> {
    List<DressingRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
    List<DressingRequest> findByDoctorIdOrderByCreatedAtDesc(String doctorId);
}
