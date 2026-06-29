package com.hms.Backend.doctor.repository;

import com.hms.Backend.doctor.model.BloodTransfusionRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface BloodTransfusionRequestRepository extends JpaRepository<BloodTransfusionRequest, Long> {

    List<BloodTransfusionRequest> findByStatusOrderByCreatedAtDesc(String status);
    List<BloodTransfusionRequest> findByPatientIdOrderByCreatedAtDesc(String patientId);
}
