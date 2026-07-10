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

    @org.springframework.data.jpa.repository.Query("SELECT m.id, m.name, m.group, m.dosageForm, COALESCE(SUM(s.quantity), 0) FROM Medicine m LEFT JOIN m.stockBatches s ON s.deleted = false GROUP BY m.id, m.name, m.group, m.dosageForm ORDER BY m.name ASC")
    List<Object[]> getAvailableItemsWithStock();

    @org.springframework.data.jpa.repository.Query("SELECT m.name FROM Medicine m WHERE m.id = :id")
    Optional<String> findNameById(@org.springframework.data.repository.query.Param("id") Long id);
}