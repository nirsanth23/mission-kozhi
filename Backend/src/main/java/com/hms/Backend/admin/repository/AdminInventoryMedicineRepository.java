package com.hms.Backend.admin.repository;

import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import com.hms.Backend.admin.model.AdminInventoryMedicine;

@Repository
public interface AdminInventoryMedicineRepository extends JpaRepository<AdminInventoryMedicine, Long> {
    Optional<AdminInventoryMedicine> findBySku(String sku);
    Optional<AdminInventoryMedicine> findByNameIgnoreCase(String name);
    Optional<AdminInventoryMedicine> findFirstByNameContainingIgnoreCase(String name);
}
