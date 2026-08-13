package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.DoctorLabRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface DoctorLabRequestRepository extends JpaRepository<DoctorLabRequest, Long> {

    Optional<DoctorLabRequest> findByClientRequestId(String clientRequestId);

    List<DoctorLabRequest> findAllByOrderBySentToLabAtDesc();

    List<DoctorLabRequest> findByStatusOrderBySentToLabAtDesc(String status);
    
    List<DoctorLabRequest> findByDoctorCodeOrderBySentToLabAtDesc(String doctorCode);

    List<DoctorLabRequest> findByVisitIdOrderBySentToLabAtDesc(Long visitId);

    List<DoctorLabRequest> findByPatientCodeOrderBySentToLabAtDesc(String patientCode);
}
