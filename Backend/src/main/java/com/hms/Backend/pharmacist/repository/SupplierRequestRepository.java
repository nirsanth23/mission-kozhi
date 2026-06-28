package com.hms.Backend.pharmacist.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import com.hms.Backend.pharmacist.model.SupplierRequest;

@Repository
public interface SupplierRequestRepository extends JpaRepository<SupplierRequest, Long> {
}
