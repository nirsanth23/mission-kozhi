package com.hms.Backend.doctor.repository;

<<<<<<< HEAD
import com.hms.Backend.doctor.model.DoctorLabRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface DoctorLabRequestRepository extends JpaRepository<DoctorLabRequest, Long> {
    List<DoctorLabRequest> findByDoctorIdOrderByCreatedAtDesc(Long doctorId);
=======
import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.doctor.model.DoctorLabRequest;

public interface DoctorLabRequestRepository extends JpaRepository<DoctorLabRequest, Long> {

    Optional<DoctorLabRequest> findByClientRequestId(String clientRequestId);

    List<DoctorLabRequest> findAllByOrderBySentToLabAtDesc();

    List<DoctorLabRequest> findByStatusOrderBySentToLabAtDesc(String status);
>>>>>>> origin/Development
}
