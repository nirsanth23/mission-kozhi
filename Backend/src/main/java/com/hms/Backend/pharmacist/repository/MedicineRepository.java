package com.hms.Backend.pharmacist.repository;

import com.hms.Backend.pharmacist.model.Medicine;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface MedicineRepository extends JpaRepository<Medicine, Long> {
    Optional<Medicine> findByNameIgnoreCase(String name);

    List<Medicine> findByNameContainingIgnoreCaseOrGroupContainingIgnoreCaseOrderByNameAsc(String name, String group);

    List<Medicine> findAllByOrderByNameAsc();
}