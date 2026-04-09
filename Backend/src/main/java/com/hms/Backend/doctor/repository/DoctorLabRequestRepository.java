package com.hms.Backend.doctor.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorLabRequest;

public interface DoctorLabRequestRepository extends JpaRepository<DoctorLabRequest, Long> {

    Optional<DoctorLabRequest> findByClientRequestId(String clientRequestId);

    List<DoctorLabRequest> findAllByOrderBySentToLabAtDesc();

    List<DoctorLabRequest> findByStatusOrderBySentToLabAtDesc(String status);
}
