package com.hms.Backend.nurse.repository;

import com.hms.Backend.nurse.model.NurseAdmissionRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface NurseAdmissionRequestRepository extends JpaRepository<NurseAdmissionRequest, Long> {
    List<NurseAdmissionRequest> findAllByOrderByCreatedAtDesc();
    List<NurseAdmissionRequest> findByStatus(String status);
    List<NurseAdmissionRequest> findByRequestedByOrderByCreatedAtDesc(String requestedBy);
}
