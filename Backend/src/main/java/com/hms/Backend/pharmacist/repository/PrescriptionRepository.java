package com.hms.Backend.pharmacist.repository;

import com.hms.Backend.pharmacist.model.Prescription;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface PrescriptionRepository extends JpaRepository<Prescription, Long> {
    List<Prescription> findByStatusOrderBySentToPharmacyAtDesc(String status);
}