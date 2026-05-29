package com.hms.Backend.pharmacist.repository;

import java.util.List;
import java.util.Optional;

import org.springframework.data.jpa.repository.JpaRepository;

import com.hms.Backend.pharmacist.model.Medicine;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {
    Optional<Medicine> findByNameIgnoreCase(String name);
    Optional<Medicine> findBySku(String sku);

    List<Medicine> findByNameContainingIgnoreCaseOrGroupContainingIgnoreCaseOrderByNameAsc(String name, String group);

    List<Medicine> findAllByOrderByNameAsc();
}