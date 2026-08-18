package com.hms.Backend.pharmacist.repository;

import com.hms.Backend.pharmacist.model.PharmacySupplyRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface PharmacySupplyRequestRepository extends JpaRepository<PharmacySupplyRequest, Long> {

    List<PharmacySupplyRequest> findAllByOrderByRequestedAtDesc();

    List<PharmacySupplyRequest> findByStatusOrderByRequestedAtDesc(String status);

    List<PharmacySupplyRequest> findByMedicineIdOrderByRequestedAtDesc(Long medicineId);

    Optional<PharmacySupplyRequest> findFirstByMedicineIdAndStatusOrderByRequestedAtDesc(Long medicineId, String status);

    Optional<PharmacySupplyRequest> findByRequestId(String requestId);
}
